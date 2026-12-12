import "dotenv/config";
import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { ApiErrorFilter } from "./common/api-error.filter.js";
import { AppModule } from "./app.module.js";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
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

  const swaggerConfig = new DocumentBuilder()
    .setTitle("VitalsGo API")
    .setDescription(
      [
        "NestJS API backed by PostgreSQL through Prisma. Traveler password authentication uses revocable database sessions.",
        "Hospital, doctor, slot, and property discovery use explicitly synthetic development records.",
        "Appointment and accommodation reservation requests persist in PostgreSQL but are not provider-confirmed.",
        "Provider, property, and platform-admin handlers enforce database-backed session identity, organization membership, role checks, and audit writes.",
        "Medical file transfer, OTP delivery, and verified external provider/property integrations are not enabled.",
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

  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port, "0.0.0.0");
}

void bootstrap();
