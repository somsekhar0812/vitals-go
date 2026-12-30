import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedPrincipal } from "../auth/auth.guard.js";
import { requireHospitalScope, requireOrganizationRole } from "../auth/staff-access.js";
import { pageNumber } from "../common/pagination.js";
import { UuidParamPipe } from "../common/uuid.pipe.js";
import { ConsentsService } from "./consents.service.js";
import { MAX_FILE_BYTES } from "./file-type.js";
import { DOCUMENT_CATEGORIES, MedicalDocumentsService, type UploadedFileData } from "./medical-documents.service.js";
import { RECORD_VIEWERS } from "./record-viewers.js";

type AuthenticatedRequest = { user: AuthenticatedPrincipal };

@ApiTags("Medical Locker")
@ApiBearerAuth()
@Controller("medical-documents")
export class MedicalDocumentsController {
  constructor(private readonly documents: MedicalDocumentsService) {}

  @Get()
  @ApiOperation({ summary: "List the authenticated traveler's documents" })
  list(@Req() request: AuthenticatedRequest, @Query("page") page?: string, @Query("limit") limit?: string) {
    return this.documents.list(request.user.id, pageNumber(page, 1, 100_000), pageNumber(limit, 20, 100));
  }

  @Post()
  @ApiOperation({ summary: "Upload a PDF, JPG or PNG of up to 10 MB to private storage" })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file", "title", "category"],
      properties: {
        file: { type: "string", format: "binary" },
        title: { type: "string", maxLength: 150 },
        category: { type: "string", enum: DOCUMENT_CATEGORIES },
      },
    },
  })
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: MAX_FILE_BYTES, files: 1, fields: 5, fieldSize: 2_000 } }))
  upload(
    @Req() request: AuthenticatedRequest,
    @UploadedFile() file: UploadedFileData | undefined,
    @Body() body: Record<string, unknown>,
  ) {
    return this.documents.upload(request.user.id, file, body ?? {});
  }

  @Get(":documentId")
  @ApiOperation({ summary: "Read one owned document's details" })
  get(@Req() request: AuthenticatedRequest, @Param("documentId", UuidParamPipe) id: string) {
    return this.documents.get(request.user.id, id);
  }

  @Patch(":documentId")
  @ApiOperation({ summary: "Rename or re-categorise an owned document" })
  update(@Req() request: AuthenticatedRequest, @Param("documentId", UuidParamPipe) id: string, @Body() body: unknown) {
    return this.documents.update(request.user.id, id, body);
  }

  @Delete(":documentId")
  @HttpCode(204)
  @ApiOperation({ summary: "Delete an owned document and its stored file" })
  remove(@Req() request: AuthenticatedRequest, @Param("documentId", UuidParamPipe) id: string) {
    return this.documents.remove(request.user.id, id);
  }

  @Post(":documentId/download-url")
  @HttpCode(200)
  @ApiOperation({ summary: "Create a download link for an owned document that works for 60 seconds" })
  download(@Req() request: AuthenticatedRequest, @Param("documentId", UuidParamPipe) id: string) {
    return this.documents.ownerDownload(request.user.id, id);
  }
}

@ApiTags("Record sharing")
@ApiBearerAuth()
@Controller("consents")
export class ConsentsController {
  constructor(private readonly consents: ConsentsService) {}

  @Get()
  @ApiOperation({ summary: "List the authenticated traveler's sharing records" })
  list(@Req() request: AuthenticatedRequest, @Query("page") page?: string, @Query("limit") limit?: string) {
    return this.consents.list(request.user.id, pageNumber(page, 1, 100_000), pageNumber(limit, 20, 100));
  }

  @Get("recipients")
  @ApiOperation({ summary: "List hospitals the traveler can share with" })
  recipients(@Req() request: AuthenticatedRequest) {
    return this.consents.recipients(request.user.id);
  }

  @Post()
  @ApiOperation({ summary: "Share chosen documents with one hospital for a limited time" })
  @ApiBody({
    schema: {
      type: "object",
      required: ["hospitalId", "documentIds", "purpose", "durationHours"],
      additionalProperties: false,
      properties: {
        hospitalId: { type: "string", format: "uuid" },
        documentIds: { type: "array", minItems: 1, maxItems: 20, items: { type: "string", format: "uuid" } },
        purpose: { type: "string", enum: ["Appointment preparation", "Care coordination", "Second opinion"] },
        durationHours: { type: "integer", enum: [24, 168, 720] },
      },
    },
  })
  grant(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.consents.grant(request.user.id, body);
  }

  @Post("revoke-all")
  @HttpCode(200)
  @ApiOperation({ summary: "Stop all current sharing" })
  revokeAll(@Req() request: AuthenticatedRequest) {
    return this.consents.revokeAll(request.user.id);
  }

  @Get(":consentId")
  @ApiOperation({ summary: "Read one sharing record" })
  get(@Req() request: AuthenticatedRequest, @Param("consentId", UuidParamPipe) id: string) {
    return this.consents.get(request.user.id, id);
  }

  @Post(":consentId/revoke")
  @HttpCode(200)
  @ApiOperation({ summary: "Stop sharing" })
  revoke(@Req() request: AuthenticatedRequest, @Param("consentId", UuidParamPipe) id: string) {
    return this.consents.revoke(request.user.id, id);
  }

  @Get(":consentId/access-log")
  @ApiOperation({ summary: "See when the hospital listed or downloaded shared documents" })
  accessLog(
    @Req() request: AuthenticatedRequest,
    @Param("consentId", UuidParamPipe) id: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.consents.accessLog(request.user.id, id, pageNumber(page, 1, 100_000), pageNumber(limit, 20, 100));
  }
}

@ApiTags("Hospital provider portal")
@ApiBearerAuth()
@Controller("provider/records")
export class SharedRecordsController {
  constructor(private readonly documents: MedicalDocumentsService) {}

  @Post(":documentId/download-url")
  @HttpCode(200)
  @ApiOperation({ summary: "Create a 60-second download link for a document shared with this hospital" })
  download(
    @Req() request: AuthenticatedRequest,
    @Param("documentId", UuidParamPipe) id: string,
    @Query("hospitalId") requestedId?: string,
  ) {
    const hospitalId = requireHospitalScope(request.user, requestedId);
    requireOrganizationRole(request.user, hospitalId, [...RECORD_VIEWERS]);
    return this.documents.sharedDownload(request.user.id, hospitalId, id);
  }
}
