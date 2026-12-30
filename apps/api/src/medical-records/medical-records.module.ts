import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { ConsentsService } from "./consents.service.js";
import { MedicalDocumentsService } from "./medical-documents.service.js";
import { ConsentsController, MedicalDocumentsController, SharedRecordsController } from "./medical-records.controller.js";
import { StorageService } from "./storage.service.js";
import { VirusScanner } from "./virus-scanner.service.js";

@Module({
  imports: [AuthModule],
  controllers: [MedicalDocumentsController, ConsentsController, SharedRecordsController],
  providers: [StorageService, VirusScanner, MedicalDocumentsService, ConsentsService],
  exports: [StorageService, MedicalDocumentsService, ConsentsService],
})
export class MedicalRecordsModule {}
