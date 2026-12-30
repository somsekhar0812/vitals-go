import { Module } from "@nestjs/common";
import { DoctorReviewController, HospitalDoctorsController } from "./hospital-doctors.controller.js";
import { HospitalDoctorsService } from "./hospital-doctors.service.js";
import { HprRegistryAdapter } from "./hpr-registry.adapter.js";
import { SlotsService } from "./slots.service.js";

@Module({
  controllers: [HospitalDoctorsController, DoctorReviewController],
  providers: [HprRegistryAdapter, HospitalDoctorsService, SlotsService],
})
export class HospitalDoctorsModule {}
