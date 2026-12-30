import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { ConsentsService } from "./consents.service.js";
import { MedicalDocumentsService } from "./medical-documents.service.js";
import { ConsentsController, MedicalDocumentsController, SharedRecordsController } from "./medical-records.controller.js";
import { StorageService } from "./storage.service.js";

@Module({
  imports: [AuthModule],
  controllers: [MedicalDocumentsController, ConsentsController, SharedRecordsController],
  providers: [StorageService, MedicalDocumentsService, ConsentsService],
  exports: [StorageService, MedicalDocumentsService],
})
export class MedicalRecordsModule {}
