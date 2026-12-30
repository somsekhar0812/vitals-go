import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { createHash } from "node:crypto";
import { Reflector } from "@nestjs/core";
import { PrismaService } from "../database/prisma.service.js";
import { IS_PUBLIC_ROUTE } from "./public.decorator.js";
import { cookieToken, saveCookie, type CookieResponse } from "./session-cookie.js";

export interface AuthenticatedPrincipal {
  id: string;
  sessionId: string;
  platformRole: "TRAVELER" | "ADMIN";
  memberships: Array<{
    role: "OWNER" | "ADMIN" | "MANAGER" | "CLINICIAN" | "STAFF";
    hospitalId: string | null;
    accommodationId: string | null;
  }>;
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** Each use moves a traveler's sign-in to 90 days ahead, written at most about once a month. */
const TRAVELER_SESSION_MS = 90 * DAY_MS;
const TRAVELER_RENEW_BELOW_MS = 60 * DAY_MS;

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_ROUTE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    // Only a trusted authentication adapter may populate request.user. A
    // caller-supplied bearer token or body field is not an identity.
    const http = context.switchToHttp();
    const request = http.getRequest<{
      headers: Record<string, string | string[] | undefined>;
      user?: AuthenticatedPrincipal;
    }>();
    const authorization = request.headers.authorization;
    const match =
      typeof authorization === "string"
        ? /^Bearer ([A-Za-z0-9_-]{40,})$/.exec(authorization)
        : /^([A-Za-z0-9_-]{40,})$/.exec(cookieToken(request.headers) ?? "");
    if (!match) {
      throw new UnauthorizedException();
    }

    const tokenHash = createHash("sha256").update(match[1]).digest("hex");
    const session = await this.prisma.userSession.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        revokedAt: true,
        user: {
          select: {
            status: true,
            platformRole: true,
            providerMemberships: {
              select: {
                role: true,
                hospitalId: true,
                accommodationId: true,
              },
            },
          },
        },
      },
    });
    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      session.user.status !== "ACTIVE"
    ) {
      throw new UnauthorizedException();
    }

    // Travelers stay signed in until they sign out, as long as they use VitalsGo
    // now and then. Hospital staff and administrators can open other people's
    // information, so their sign-ins still end after the fixed time.
    const now = Date.now();
    if (
      session.user.platformRole === "TRAVELER" &&
      session.user.providerMemberships.length === 0 &&
      session.expiresAt.getTime() < now + TRAVELER_RENEW_BELOW_MS
    ) {
      await this.prisma.userSession.updateMany({
        where: { id: session.id, revokedAt: null },
        data: { expiresAt: new Date(now + TRAVELER_SESSION_MS) },
      });
      if (authorization === undefined) saveCookie(request.headers, http.getResponse<CookieResponse>(), match[1]);
    }

    request.user = {
      id: session.userId,
      sessionId: session.id,
      platformRole: session.user.platformRole,
      memberships: session.user.providerMemberships,
    };
    return true;
  }
}
