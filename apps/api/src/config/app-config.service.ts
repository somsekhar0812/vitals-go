import { Injectable } from "@nestjs/common";
import type { PublicAppConfig } from "@vitalsgo/contracts";

@Injectable()
export class AppConfigService {
  getPublicConfig(): PublicAppConfig {
    return {
      serviceMode: "demo",
      apiVersion: 1,
      features: {
        authentication: true,
        providerDiscovery: true,
        appointmentBooking: true,
        accommodationBooking: true,
        medicalDocumentStorage: false,
      },
    };
  }
}
