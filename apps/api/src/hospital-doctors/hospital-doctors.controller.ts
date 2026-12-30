import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedPrincipal } from "../auth/auth.guard.js";
import { requireHospitalScope, requireOrganizationRole, requirePlatformAdmin } from "../auth/staff-access.js";
import { UuidParamPipe } from "../common/uuid.pipe.js";
import { HospitalDoctorsService } from "./hospital-doctors.service.js";
import { SlotsService } from "./slots.service.js";

type StaffRequest = { user: AuthenticatedPrincipal };

function managedHospital(request: StaffRequest, requestedId?: string): string {
  const hospitalId = requireHospitalScope(request.user, requestedId);
  requireOrganizationRole(request.user, hospitalId, ["OWNER", "ADMIN", "MANAGER"]);
  return hospitalId;
}

const hprBody = { schema: { type: "object", required: ["hprId"], properties: { hprId: { type: "string" } } } };

@ApiTags("Hospital provider portal")
@ApiBearerAuth()
@Controller("provider")
export class HospitalDoctorsController {
  constructor(
    private readonly doctors: HospitalDoctorsService,
    private readonly slots: SlotsService,
  ) {}

  @Get("doctors")
  @ApiOperation({ summary: "List doctors at the scoped hospital, with their review status" })
  list(@Req() request: StaffRequest, @Query("hospitalId") requestedId?: string) {
    return this.doctors.list(requireHospitalScope(request.user, requestedId));
  }

  @Get("specialties")
  @ApiOperation({ summary: "List specialties a doctor can be given" })
  specialties(@Req() request: StaffRequest, @Query("hospitalId") requestedId?: string) {
    requireHospitalScope(request.user, requestedId);
    return this.doctors.specialties();
  }

  @Post("doctors/registry-lookup")
  @HttpCode(200)
  @ApiOperation({ summary: "Look up a doctor in the government registry by HPR ID; 503 until it is connected" })
  @ApiBody(hprBody)
  lookup(@Req() request: StaffRequest, @Body() body: unknown, @Query("hospitalId") requestedId?: string) {
    managedHospital(request, requestedId);
    return this.doctors.lookup(body);
  }

  @Post("doctors")
  @ApiOperation({ summary: "Add a doctor by hand or from the government registry; VitalsGo must approve before travelers see them" })
  @ApiBody({
    schema: {
      type: "object",
      required: ["specialtyId"],
      description: "Send either hprId, or name, qualifications, registrationNumber and medicalCouncil.",
      properties: {
        hprId: { type: "string" },
        name: { type: "string" },
        qualifications: { type: "string" },
        registrationNumber: { type: "string" },
        medicalCouncil: { type: "string" },
        specialtyId: { type: "string", format: "uuid" },
        biography: { type: "string" },
        languages: { type: "array", items: { type: "string" } },
        consultationFee: { type: "string", example: "800" },
      },
    },
  })
  create(@Req() request: StaffRequest, @Body() body: unknown, @Query("hospitalId") requestedId?: string) {
    return this.doctors.create(request.user.id, managedHospital(request, requestedId), body);
  }

  @Patch("doctors/:doctorId")
  @ApiOperation({ summary: "Update, hide or show a doctor; identity changes need a new review" })
  update(
    @Req() request: StaffRequest,
    @Param("doctorId", UuidParamPipe) id: string,
    @Body() body: unknown,
    @Query("hospitalId") requestedId?: string,
  ) {
    return this.doctors.update(request.user.id, managedHospital(request, requestedId), id, body);
  }

  @Post("doctors/:doctorId/registry")
  @HttpCode(200)
  @ApiOperation({ summary: "Link a doctor to the government registry when the registration number matches" })
  @ApiBody(hprBody)
  link(
    @Req() request: StaffRequest,
    @Param("doctorId", UuidParamPipe) id: string,
    @Body() body: unknown,
    @Query("hospitalId") requestedId?: string,
  ) {
    return this.doctors.linkRegistry(request.user.id, managedHospital(request, requestedId), id, body);
  }

  @Get("doctors/:doctorId/slots")
  @ApiOperation({ summary: "List a doctor's appointment times on one date" })
  listSlots(
    @Req() request: StaffRequest,
    @Param("doctorId", UuidParamPipe) id: string,
    @Query("date") date?: string,
    @Query("hospitalId") requestedId?: string,
  ) {
    return this.slots.list(requireHospitalScope(request.user, requestedId), id, date);
  }

  @Post("doctors/:doctorId/slots")
  @ApiOperation({ summary: "Add repeating appointment times; overlapping ones are skipped" })
  @ApiBody({
    schema: {
      type: "object",
      required: ["from", "to", "weekdays", "startTime", "endTime", "slotMinutes"],
      properties: {
        from: { type: "string", format: "date" },
        to: { type: "string", format: "date" },
        weekdays: { type: "array", items: { type: "integer", minimum: 0, maximum: 6 }, description: "0 is Sunday" },
        startTime: { type: "string", example: "09:00" },
        endTime: { type: "string", example: "13:00" },
        slotMinutes: { type: "integer", minimum: 5, maximum: 180 },
      },
    },
  })
  addSlots(
    @Req() request: StaffRequest,
    @Param("doctorId", UuidParamPipe) id: string,
    @Body() body: unknown,
    @Query("hospitalId") requestedId?: string,
  ) {
    return this.slots.add(request.user.id, managedHospital(request, requestedId), id, body);
  }

  @Post("doctors/:doctorId/slots/close")
  @HttpCode(200)
  @ApiOperation({ summary: "Remove free appointment times; booked ones are kept" })
  closeSlots(
    @Req() request: StaffRequest,
    @Param("doctorId", UuidParamPipe) id: string,
    @Body() body: unknown,
    @Query("hospitalId") requestedId?: string,
  ) {
    return this.slots.close(request.user.id, managedHospital(request, requestedId), id, body);
  }
}

@ApiTags("Platform administration")
@ApiBearerAuth()
@Controller("admin/doctors")
export class DoctorReviewController {
  constructor(private readonly doctors: HospitalDoctorsService) {}

  @Get()
  @ApiOperation({ summary: "List doctors waiting for approval" })
  pending(@Req() request: StaffRequest) {
    requirePlatformAdmin(request.user);
    return this.doctors.pending();
  }

  @Patch(":doctorId")
  @ApiOperation({ summary: "Approve or reject a doctor" })
  @ApiBody({ schema: { type: "object", required: ["status"], properties: { status: { type: "string", enum: ["VERIFIED", "REJECTED"] } } } })
  review(@Req() request: StaffRequest, @Param("doctorId", UuidParamPipe) id: string, @Body() body: unknown) {
    requirePlatformAdmin(request.user);
    return this.doctors.review(request.user.id, id, body);
  }
}
