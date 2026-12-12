import { apiBaseUrl } from "@/utils/api-base-url";
import { createApiClient } from "@vitalsgo/api-client";


export type Specialty = { id: string; name: string; description: string | null };
export type Service = { id: string; name: string; specialtyId: string | null; description: string | null };
export type DoctorChoice = {
  id: string;
  name: string;
  hospital: { id: string; name: string; city: string };
  specialty: { id: string; name: string } | null;
  qualifications: string | null;
};
export type FacilityChoice = { id: string; name: string; city: string; address: string; specialties: string[] };
export type ServiceFacility = { id: string; name: string; city: string; address: string };
export type SpecialtyServiceDetail = {
  specialty: Specialty | null;
  service: Service | null;
  serviceFacility: ServiceFacility | null;
  doctors: DoctorChoice[];
  facilities: FacilityChoice[];
};

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function getSpecialtyServiceDetail(
  params: { specialtyId?: string; specialtyName?: string; hospitalId?: string; serviceId?: string },
  signal: AbortSignal
): Promise<SpecialtyServiceDetail> {
  if (params.specialtyId && !uuid.test(params.specialtyId)) throw new Error("This specialty link is invalid.");
  if (params.hospitalId && !uuid.test(params.hospitalId)) throw new Error("This facility link is invalid.");
  if (params.serviceId && !uuid.test(params.serviceId)) throw new Error("This service link is invalid.");
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("Specialty details are not configured.");
  const api = createApiClient({ baseUrl, fetch: (input, init) => fetch(input, { ...init, signal }) });

  let specialty: Specialty | null = null;
  if (params.specialtyId || params.specialtyName) {
    const page = await api.specialties.list<Specialty>({ q: params.specialtyName, page: 1, limit: 100 });
    specialty = page.items.find((item) => item.id === params.specialtyId) ?? null;
  }

  let service: Service | null = null;
  let serviceFacility: ServiceFacility | null = null;
  if (params.hospitalId && params.serviceId) {
    const [hospital, services] = await Promise.all([
      api.hospitals.get<ServiceFacility>(params.hospitalId),
      api.hospitals.services<Service>(params.hospitalId, { page: 1, limit: 100 })
    ]);
    service = services.items.find((item) => item.id === params.serviceId) ?? null;
    if (!service) throw new Error("This service is no longer listed.");
    serviceFacility = hospital;
  }

  const specialtyId = service?.specialtyId ?? specialty?.id;
  const [doctors, facilities] = specialtyId ? await Promise.all([
    api.doctors.list<DoctorChoice>({ specialtyId, page: 1, limit: 100 }),
    api.hospitals.list<FacilityChoice>({ specialtyId, page: 1, limit: 100 })
  ]) : [{ items: [] as DoctorChoice[] }, { items: [] as FacilityChoice[] }];

  if (!specialty && !service) throw new Error("Specialty or service details could not be found.");
  return { specialty, service, serviceFacility, doctors: doctors.items, facilities: facilities.items };
}
