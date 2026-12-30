import "dotenv/config";
import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { ApiErrorFilter } from "./common/api-error.filter.js";
import { AppModule } from "./app.module.js";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.disable("x-powered-by");
  // Set to the number of proxies you run in front of the API. Never guess: a
  // wrong value lets callers fake their address and avoid per-client limits.
  const proxyHops = Number(process.env.TRUST_PROXY_HOPS);
  if (proxyHops > 0) app.set("trust proxy", proxyHops);
  app.use((_request: unknown, response: { setHeader(name: string, value: string): void }, next: () => void) => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("X-Frame-Options", "DENY");
    response.setHeader("Referrer-Policy", "no-referrer");
    response.setHeader("Cache-Control", "no-store");
    next();
  });
  const browserOrigins = process.env.CORS_ORIGINS?.split(",").map((origin) => origin.trim()).filter(Boolean);
  if (browserOrigins?.length) app.enableCors({ origin: browserOrigins, methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"], allowedHeaders: ["content-type", "authorization"] });
  app.setGlobalPrefix("api");
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new ApiErrorFilter());

  if (process.env.NODE_ENV !== "production") setUpApiDocs(app);

  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port, "0.0.0.0");
}

function setUpApiDocs(app: NestExpressApplication): void {
  const swaggerConfig = new DocumentBuilder()
    .setTitle("VitalsGo API")
    .setDescription(
      [
        "NestJS API backed by PostgreSQL through Prisma. Traveler password authentication uses revocable database sessions.",
        "Hospital, doctor, slot, and property discovery use explicitly synthetic development records.",
        "Appointment and accommodation reservation requests persist in PostgreSQL but are not provider-confirmed.",
        "Provider, property, and platform-admin handlers enforce database-backed session identity, organization membership, role checks, and audit writes.",
        "Medical files need the STORAGE_* settings and email needs the SMTP_* settings; without them those routes return 503. Verified external provider/property integrations are not enabled.",
        "Create the first platform administrator only through the one-time operator bootstrap command.",
      ].join(" "),
    )
    .setVersion("0.1.0")
    .addBearerAuth()
    .build();
  const openApiDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("docs", app, openApiDocument, {
    useGlobalPrefix: true,
    jsonDocumentUrl: "docs-json",
    swaggerOptions: { persistAuthorization: false },
  });
}

void bootstrap();
