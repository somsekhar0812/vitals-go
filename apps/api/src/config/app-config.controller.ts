import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { Public } from "../auth/public.decorator.js";
import { AppConfigService } from "./app-config.service.js";

@Controller("app")
@ApiTags("Application configuration")
export class AppConfigController {
  constructor(private readonly config: AppConfigService) {}

  @Public()
  @Get("config")
  @ApiOperation({ summary: "Get public configuration and service availability" })
  getPublicConfig() {
    return this.config.getPublicConfig();
  }
}
