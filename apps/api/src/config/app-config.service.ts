import { Injectable } from "@nestjs/common";
import type { PublicAppConfig } from "@vitalsgo/contracts";
import { StorageService } from "../medical-records/storage.service.js";

@Injectable()
export class AppConfigService {
  constructor(private readonly storage: StorageService) {}

  getPublicConfig(): PublicAppConfig {
    return {
      serviceMode: "demo",
      apiVersion: 1,
      features: {
        authentication: true,
        providerDiscovery: true,
        appointmentBooking: true,
        accommodationBooking: true,
        medicalDocumentStorage: this.storage.configured,
      },
    };
  }
}
