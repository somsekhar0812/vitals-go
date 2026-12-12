import {
  BadRequestException,
  ForbiddenException,
} from "@nestjs/common";
import type { AuthenticatedPrincipal } from "./auth.guard.js";

export function requirePlatformAdmin(user: AuthenticatedPrincipal): void {
  if (user.platformRole !== "ADMIN") {
    throw new ForbiddenException({
      code: "PLATFORM_ADMIN_REQUIRED",
      message: "Platform administrator access is required.",
    });
  }
}

export function requireHospitalScope(
  user: AuthenticatedPrincipal,
  requestedId?: string,
): string {
  const memberships = user.memberships.filter(
    (membership) => membership.hospitalId !== null,
  );
  return selectOrganization(memberships, requestedId, "hospitalId");
}

export function requireAccommodationScope(
  user: AuthenticatedPrincipal,
  requestedId?: string,
): string {
  const memberships = user.memberships.filter(
    (membership) => membership.accommodationId !== null,
  );
  return selectOrganization(memberships, requestedId, "accommodationId");
}

export function requireOrganizationRole(
  user: AuthenticatedPrincipal,
  organizationId: string,
  allowedRoles: AuthenticatedPrincipal["memberships"][number]["role"][],
): void {
  const membership = user.memberships.find(
    (item) =>
      (item.hospitalId === organizationId ||
        item.accommodationId === organizationId) &&
      allowedRoles.includes(item.role),
  );
  if (!membership) {
    throw new ForbiddenException({
      code: "ORGANIZATION_ROLE_REQUIRED",
      message: "Your organization role does not permit this action.",
    });
  }
}

function selectOrganization(
  memberships: AuthenticatedPrincipal["memberships"],
  requestedId: string | undefined,
  field: "hospitalId" | "accommodationId",
): string {
  if (memberships.length === 0) {
    throw new ForbiddenException({
      code: "ORGANIZATION_ACCESS_REQUIRED",
      message: "An active organization membership is required.",
    });
  }
  if (requestedId) {
    const membership = memberships.find((item) => item[field] === requestedId);
    if (!membership) {
      throw new ForbiddenException({
        code: "ORGANIZATION_ACCESS_DENIED",
        message: "You do not have access to this organization.",
      });
    }
    return requestedId;
  }
  const organizations = [
    ...new Set(
      memberships
        .map((item) => item[field])
        .filter((value): value is string => value !== null),
    ),
  ];
  if (organizations.length !== 1) {
    throw new BadRequestException({
      code: "ORGANIZATION_REQUIRED",
      message: "Specify an organization the authenticated user belongs to.",
    });
  }
  return organizations[0];
}
