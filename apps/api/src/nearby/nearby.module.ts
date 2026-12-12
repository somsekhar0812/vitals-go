import { Module } from "@nestjs/common";
import { EkaCareAdapter } from "./eka-care.adapter.js";
import { GooglePlacesAdapter } from "./google-places.adapter.js";
import { NearbyController } from "./nearby.controller.js";
import { NearbyService } from "./nearby.service.js";

@Module({
  controllers: [NearbyController],
  providers: [NearbyService, GooglePlacesAdapter, EkaCareAdapter],
})
export class NearbyModule {}
