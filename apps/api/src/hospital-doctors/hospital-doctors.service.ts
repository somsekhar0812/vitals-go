import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma, type Doctor } from "@prisma/client";
import { apiError } from "../appointments/api-error.js";
import { PrismaService } from "../database/prisma.service.js";
import { HprRegistryAdapter } from "./hpr-registry.adapter.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HPR_ID = /^[A-Za-z0-9._@-]{4,100}$/;
const IDENTITY_FIELDS = ["name", "qualifications", "registrationNumber", "medicalCouncil"] as const;
const LISTING_FIELDS = ["specialtyId", "biography", "languages", "consultationFee"] as const;
const include = { specialty: { select: { id: true, name: true } } } satisfies Prisma.DoctorInclude;
type DoctorRow = Prisma.DoctorGetPayload<{ include: typeof include }>;

@Injectable()
export class HospitalDoctorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: HprRegistryAdapter,
  ) {}

  async list(hospitalId: string) {
    const doctors = await this.prisma.doctor.findMany({ where: { hospitalId }, include, orderBy: { name: "asc" } });
    return { items: doctors.map((doctor) => this.view(doctor)), registryConnected: this.registry.configured };
  }

  async specialties() {
    return { items: await this.prisma.specialty.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }) };
  }

  /** Shows what the registry says before the hospital decides to add the doctor. */
  async lookup(input: unknown) {
    return this.registry.lookup(this.hprId(this.object(input, ["hprId"]).hprId));
  }

  /** With an HPR ID, identity details come from the registry and cannot be typed over. */
  async create(actorId: string, hospitalId: string, input: unknown) {
    const body = this.object(input, ["hprId", ...IDENTITY_FIELDS, ...LISTING_FIELDS]);
    let identity: Prisma.DoctorUncheckedCreateInput;
    if (body.hprId !== undefined) {
      if (IDENTITY_FIELDS.some((field) => field in body)) throw this.invalid("hprId");
      identity = { hospitalId, ...(await this.registry.lookup(this.hprId(body.hprId))), source: "HPR", registryCheckedAt: new Date() };
    } else {
      identity = {
        hospitalId,
        name: this.text(body.name, "name", 150),
        qualifications: this.text(body.qualifications, "qualifications", 300),
        registrationNumber: this.text(body.registrationNumber, "registrationNumber", 50),
        medicalCouncil: this.text(body.medicalCouncil, "medicalCouncil", 150),
      };
    }
    const listing = await this.listing(body);
    if (!listing.specialtyId) throw this.invalid("specialtyId");
    return this.save(async (tx) => {
      const doctor = await tx.doctor.create({ data: { ...identity, ...listing, consultationType: "In-person" }, include });
      await this.audit(tx, actorId, doctor.id, "ADD_DOCTOR", { hospitalId, source: doctor.source });
      return doctor;
    });
  }

  /** Changing who the doctor is needs a new VitalsGo review; changing the fee or bio does not. */
  async update(actorId: string, hospitalId: string, id: string, input: unknown) {
    const body = this.object(input, ["isListed", ...IDENTITY_FIELDS, ...LISTING_FIELDS]);
    const current = await this.owned(hospitalId, id);
    const data: Prisma.DoctorUncheckedUpdateInput = await this.listing(body);
    if ("isListed" in body) {
      if (typeof body.isListed !== "boolean") throw this.invalid("isListed");
      data.isListed = body.isListed;
    }
    const changed: string[] = [];
    for (const field of IDENTITY_FIELDS) {
      if (!(field in body)) continue;
      const value = this.text(body[field], field, { name: 150, qualifications: 300, registrationNumber: 50, medicalCouncil: 150 }[field]);
      if (value === current[field]) continue;
      data[field] = value;
      changed.push(field);
    }
    if (changed.length > 0) {
      if (current.source === "HPR") {
        throw apiError(HttpStatus.CONFLICT, "REGISTRY_DETAILS_LOCKED", "These details came from the government registry and can only be changed there.");
      }
      data.status = "PENDING";
    }
    return this.save(async (tx) => {
      const doctor = await tx.doctor.update({ where: { id }, data, include });
      await this.audit(tx, actorId, id, "UPDATE_DOCTOR", { changedFields: Object.keys(data) });
      return doctor;
    });
  }

  /** Links a typed-in doctor to the registry, but only when the registration matches. */
  async linkRegistry(actorId: string, hospitalId: string, id: string, input: unknown) {
    const hprId = this.hprId(this.object(input, ["hprId"]).hprId);
    const current = await this.owned(hospitalId, id);
    const found = await this.registry.lookup(hprId);
    if (current.registrationNumber && this.normal(current.registrationNumber) !== this.normal(found.registrationNumber)) {
      throw apiError(HttpStatus.CONFLICT, "REGISTRATION_MISMATCH", "The registry has a different registration number for this HPR ID. Check that it belongs to this doctor.");
    }
    const renamed = this.normal(current.name) !== this.normal(found.name);
    return this.save(async (tx) => {
      const doctor = await tx.doctor.update({
        where: { id },
        data: {
          ...found,
          qualifications: found.qualifications ?? current.qualifications,
          source: "HPR",
          registryCheckedAt: new Date(),
          ...(renamed || !current.registrationNumber ? { status: "PENDING" } : {}),
        },
        include,
      });
      await this.audit(tx, actorId, id, "LINK_DOCTOR_REGISTRY", { renamed });
      return doctor;
    });
  }

  async pending() {
    const doctors = await this.prisma.doctor.findMany({
      where: { status: "PENDING" },
      include: { ...include, hospital: { select: { name: true, city: true, verificationStatus: true } } },
      orderBy: { createdAt: "asc" },
      take: 100,
    });
    return { items: doctors.map((doctor) => ({ ...this.view(doctor), hospital: doctor.hospital })) };
  }

  async review(actorId: string, id: string, input: unknown) {
    const { status } = this.object(input, ["status"]);
    if (status !== "VERIFIED" && status !== "REJECTED") throw this.invalid("status");
    return this.save(async (tx) => {
      const changed = await tx.doctor.updateMany({ where: { id, status: "PENDING" }, data: { status } });
      if (changed.count !== 1) throw apiError(HttpStatus.CONFLICT, "NOT_WAITING_FOR_REVIEW", "This doctor is not waiting for review.");
      const doctor = await tx.doctor.findUniqueOrThrow({ where: { id }, include });
      if (status === "VERIFIED" && doctor.specialty) {
        // Travelers find hospitals by the specialties they offer.
        await tx.hospitalService.upsert({
          where: { hospitalId_name: { hospitalId: doctor.hospitalId, name: doctor.specialty.name } },
          create: { hospitalId: doctor.hospitalId, name: doctor.specialty.name, specialtyId: doctor.specialty.id },
          update: { specialtyId: doctor.specialty.id },
        });
      }
      await this.audit(tx, actorId, id, "REVIEW_DOCTOR", { status });
      return doctor;
    });
  }

  async owned(hospitalId: string, id: string): Promise<Doctor> {
    const doctor = await this.prisma.doctor.findFirst({ where: { id, hospitalId } });
    if (!doctor) throw apiError(HttpStatus.NOT_FOUND, "DOCTOR_NOT_FOUND", "Doctor not found.");
    return doctor;
  }

  private async save(work: (tx: Prisma.TransactionClient) => Promise<DoctorRow>) {
    try {
      return this.view(await this.prisma.$transaction(work));
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw apiError(HttpStatus.CONFLICT, "DOCTOR_ALREADY_ADDED", "This doctor is already on your hospital's list.");
      }
      throw error;
    }
  }

  private audit(tx: Prisma.TransactionClient, actorId: string, resourceId: string, action: string, metadata: Prisma.InputJsonObject) {
    return tx.accessAuditLog.create({ data: { actorId, resourceType: "doctor", resourceId, action, metadata } });
  }

  private async listing(body: Record<string, unknown>) {
    const data: { specialtyId?: string; biography?: string | null; languages?: string[]; consultationFee?: string | null } = {};
    if ("specialtyId" in body) {
      const id = body.specialtyId;
      if (typeof id !== "string" || !UUID.test(id) || !(await this.prisma.specialty.findUnique({ where: { id }, select: { id: true } }))) {
        throw this.invalid("specialtyId");
      }
      data.specialtyId = id;
    }
    if ("biography" in body) data.biography = body.biography ? this.text(body.biography, "biography", 1000) : null;
    if ("languages" in body) {
      if (!Array.isArray(body.languages) || body.languages.length > 10) throw this.invalid("languages");
      data.languages = body.languages.map((item) => this.text(item, "languages", 40));
    }
    if ("consultationFee" in body) {
      const fee = body.consultationFee;
      if (fee && (typeof fee !== "string" || !/^\d{1,7}(?:\.\d{1,2})?$/.test(fee))) throw this.invalid("consultationFee");
      data.consultationFee = (fee as string) || null;
    }
    return data;
  }

  private view(doctor: DoctorRow) {
    return {
      id: doctor.id,
      name: doctor.name,
      qualifications: doctor.qualifications,
      biography: doctor.biography,
      languages: doctor.languages,
      consultationFee: doctor.consultationFee?.toString() ?? null,
      status: doctor.status,
      isListed: doctor.isListed,
      source: doctor.source === "HPR" ? "government_registry" : "hospital",
      registrationNumber: doctor.registrationNumber,
      medicalCouncil: doctor.medicalCouncil,
      hprId: doctor.hprId,
      registryCheckedAt: doctor.registryCheckedAt?.toISOString() ?? null,
      specialty: doctor.specialty,
    };
  }

  private normal(value: string): string {
    return value.toLowerCase().replace(/^dr\.?\s+/, "").replace(/[^\p{L}\p{N}]/gu, "");
  }

  private hprId(value: unknown): string {
    if (typeof value !== "string" || !HPR_ID.test(value.trim())) throw this.invalid("hprId");
    return value.trim();
  }

  private object(input: unknown, allowed: readonly string[]): Record<string, unknown> {
    if (!input || typeof input !== "object" || Array.isArray(input)) throw this.invalid("request");
    const body = input as Record<string, unknown>;
    const unknownField = Object.keys(body).find((key) => !allowed.includes(key));
    if (unknownField || Object.keys(body).length === 0) throw this.invalid("request");
    return body;
  }

  private text(value: unknown, field: string, maximum: number): string {
    if (typeof value !== "string" || !value.trim() || value.length > maximum) throw this.invalid(field);
    return value.trim();
  }

  private invalid(field: string) {
    return apiError(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", `The ${field} field is invalid.`);
  }
}
