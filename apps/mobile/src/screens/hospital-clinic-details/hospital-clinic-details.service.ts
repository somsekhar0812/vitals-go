import { apiBaseUrl } from "@/utils/api-base-url";
import { createApiClient } from "@vitalsgo/api-client";


export type HospitalDetails = {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string | null;
  email: string | null;
  operatingHours: unknown;
  facilities: string[];
  verificationStatus: string;
  updatedAt: string;
  specialties: string[];
  source: string;
  isDemo: boolean;
};

export type HospitalService = { id: string; name: string; specialtyId: string | null; description: string | null };
export type HospitalReviews = { items: { id: string; rating: number; comment: string | null }[]; total: number; average: number | null };
export type HospitalClinicDetails = {
  reviews: HospitalReviews | null;
  hospital: HospitalDetails;
  services: HospitalService[];
  servicesNote: string | null;
  servicesUnavailable: boolean;
};

export async function getHospitalClinicDetails(hospitalId: string, signal: AbortSignal): Promise<HospitalClinicDetails> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(hospitalId)) {
    throw new Error("This facility link is invalid.");
  }
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("Facility details are not configured. Try again later.");
  const api = createApiClient({ baseUrl, fetch: (input, init) => fetch(input, { ...init, signal }) });
  const [hospitalResult, servicesResult, reviewsResult] = await Promise.allSettled([
    api.hospitals.get<HospitalDetails>(hospitalId),
    api.hospitals.services<HospitalService>(hospitalId, { page: 1, limit: 100 }),
    api.hospitals.reviews<HospitalReviews>(hospitalId)
  ]);
  if (hospitalResult.status === "rejected") throw hospitalResult.reason;
  return {
    hospital: hospitalResult.value,
    reviews: reviewsResult.status === "fulfilled" ? reviewsResult.value : null,
    services: servicesResult.status === "fulfilled" ? servicesResult.value.items : [],
    servicesNote: servicesResult.status === "fulfilled"
      ? "Demo service entries only · not verified or bookable."
      : "Service information could not be loaded.",
    servicesUnavailable: servicesResult.status === "rejected"
  };
}
