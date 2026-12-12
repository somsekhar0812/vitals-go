import { Controller, Get, HttpStatus, Query } from "@nestjs/common";
import { ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import { apiError } from "../appointments/api-error.js";
import { Public } from "../auth/public.decorator.js";
import { NearbyService } from "./nearby.service.js";

function coordinate(value: string | undefined, field: string, min: number, max: number): number {
  if (value === undefined || value.trim() === "") {
    throw apiError(HttpStatus.BAD_REQUEST, "INVALID_LOCATION", `A ${field} is required.`);
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw apiError(HttpStatus.BAD_REQUEST, "INVALID_LOCATION", `${field} must be between ${min} and ${max}.`);
  }
  return parsed;
}

function boundedInt(value: string | undefined, fallback: number, min: number, max: number): number {
  if (value === undefined || value.trim() === "") return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw apiError(HttpStatus.BAD_REQUEST, "INVALID_PARAMETER", "A numeric value is required.");
  }
  return Math.min(Math.max(Math.trunc(parsed), min), max);
}

@Controller("nearby")
@Public()
@ApiTags("Nearby providers")
export class NearbyController {
  constructor(private readonly nearby: NearbyService) {}

  @Get("sources")
  @ApiOperation({ summary: "List configured nearby-provider sources" })
  sources() {
    return { sources: this.nearby.configuredSources() };
  }

  @Get("facilities")
  @ApiOperation({ summary: "Find nearby hospitals from configured external sources" })
  @ApiQuery({ name: "lat", required: true, type: Number })
  @ApiQuery({ name: "lng", required: true, type: Number })
  @ApiQuery({ name: "radiusMeters", required: false, type: Number })
  @ApiQuery({ name: "limit", required: false, type: Number })
  facilities(
    @Query("lat") lat?: string,
    @Query("lng") lng?: string,
    @Query("radiusMeters") radiusMeters?: string,
    @Query("limit") limit?: string,
  ) {
    return this.nearby.searchNearby({
      lat: coordinate(lat, "latitude", -90, 90),
      lng: coordinate(lng, "longitude", -180, 180),
      radiusMeters: boundedInt(radiusMeters, 7_500, 100, 50_000),
      limit: boundedInt(limit, 20, 1, 20),
    });
  }
}
