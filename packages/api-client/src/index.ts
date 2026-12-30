import type {
  ApiError,
  Page,
  PageQuery,
  Profile,
  ProfilePatch,
  PublicAppConfig,
} from "@vitalsgo/contracts";
import { websiteSession } from "./website-session.js";

export * from "./map-tiles.js";
export { websiteSession };

export interface ApiClientOptions {
  baseUrl?: string;
  getAccessToken?: () => string | undefined;
  fetch?: typeof fetch;
  /** Set by websites: the sign-in is then a cookie, and the server needs to know which website is asking. */
  website?: "traveler" | "hospital" | "admin" | "property";
}

export class ApiClientError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

type Query = object;

export function createApiClient(options: ApiClientOptions = {}) {
  const baseUrl = (options.baseUrl ?? "").replace(/\/$/, "");
  const fetcher = options.fetch ?? fetch;

  async function request<T>(
    path: string,
    init: RequestInit = {},
    query?: Query,
    extraHeaders?: Record<string, string>,
  ): Promise<T> {
    const url = new URL(`${baseUrl}/api${path}`, globalThis.location?.origin ?? "http://localhost");
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }

    const headers = new Headers(init.headers);
    for (const [key, value] of Object.entries(extraHeaders ?? {})) {
      if (value) headers.set(key, value);
    }
    if (typeof init.body === "string") headers.set("content-type", "application/json");
    if (options.website) headers.set("x-vitalsgo-client", options.website);
    const token = options.website ? websiteSession.oldKey() : options.getAccessToken?.();
    if (token) headers.set("authorization", `Bearer ${token}`);

    const response = await fetcher(url, { ...init, headers });
    if (response.status === 204) return undefined as T;

    const body: unknown = await response.json().catch(() => undefined);
    if (!response.ok) {
      const error = body as Partial<ApiError> | undefined;
      throw new ApiClientError(
        response.status,
        error?.code ?? "REQUEST_FAILED",
        error?.message ?? "The request could not be completed",
      );
    }
    return body as T;
  }

  const get = <T>(path: string, query?: Query) => request<T>(path, {}, query);
  const post = <T>(path: string, body?: unknown, extraHeaders?: Record<string, string>) =>
    request<T>(
      path,
      { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) },
      undefined,
      extraHeaders,
    );
  const patch = <T>(path: string, body: unknown) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(body) });
  const put = <T>(path: string, body: unknown) =>
    request<T>(path, { method: "PUT", body: JSON.stringify(body) });
  const del = <T>(path: string) => request<T>(path, { method: "DELETE" });
  const id = (value: string) => encodeURIComponent(value);

  return {
    config: () => get<PublicAppConfig>("/app/config"),
    auth: {
      register: <T>(body: unknown) => post<T>("/auth/register", body),
      login: <T>(body: unknown) => post<T>("/auth/login", body),
      logout: <T>() => post<T>("/auth/logout"),
      moveToCookie: <T>() => post<T>("/auth/session/cookie"),
      forgotPassword: <T>(body: { email: string }) => post<T>("/auth/password/forgot", body),
      resetPassword: <T>(body: { token: string; password: string }) => post<T>("/auth/password/reset", body),
      changePassword: <T>(body: { currentPassword: string; newPassword: string }) =>
        post<T>("/auth/password/change", body),
      requestEmailVerification: <T>() => post<T>("/auth/email/verification"),
      verifyEmail: <T>(body: { token: string }) => post<T>("/auth/email/verify", body),
    },
    me: {
      get: () => get<Profile>("/me"),
      update: (body: ProfilePatch) => patch<Profile>("/me", body),
      updatePreferences: <T>(body: unknown) => patch<T>("/me/preferences", body),
      exportData: <T>() => get<T>("/me/export"),
      delete: <T>(body: { password: string }) => post<T>("/me/delete", body),
    },
    twoFactor: {
      status: <T>() => get<T>("/me/two-factor"),
      setup: <T>(body: { password: string }) => post<T>("/me/two-factor/setup", body),
      enable: <T>(body: { code: string }) => post<T>("/me/two-factor/enable", body),
      disable: <T>(body: { password: string; code: string }) => post<T>("/me/two-factor/disable", body),
    },
    healthCard: {
      create: <T>(fields: string[]) => post<T>("/health-card", { fields }),
      status: <T>() => get<T>("/health-card"),
      stop: () => del<void>("/health-card"),
      open: <T>(token: string) => post<T>("/health-card/open", { token }),
    },
    hospitals: {
      list: <T>(query: PageQuery & { city?: string; specialtyId?: string; q?: string }) =>
        get<Page<T>>("/hospitals", query),
      get: <T>(hospitalId: string) => get<T>(`/hospitals/${id(hospitalId)}`),
      reviews: <T>(hospitalId: string) => get<T>(`/hospitals/${id(hospitalId)}/reviews`),
      doctors: <T>(hospitalId: string, query?: PageQuery) =>
        get<Page<T>>(`/hospitals/${id(hospitalId)}/doctors`, query),
      services: <T>(hospitalId: string, query?: PageQuery) =>
        get<Page<T>>(`/hospitals/${id(hospitalId)}/services`, query),
    },
    specialties: {
      list: <T>(query: PageQuery & { q?: string } = {}) => get<Page<T>>("/specialties", query),
    },
    nearby: {
      sources: <T>() => get<T>("/nearby/sources"),
      facilities: <T>(query: { lat: number; lng: number; radiusMeters?: number; limit?: number }) =>
        get<T>("/nearby/facilities", query),
    },
    doctors: {
      list: <T>(query: PageQuery & { city?: string; specialtyId?: string; q?: string } = {}) =>
        get<Page<T>>("/doctors", query),
      get: <T>(doctorId: string) => get<T>(`/doctors/${id(doctorId)}`),
      slots: <T>(doctorId: string, date: string) =>
        get<Page<T>>(`/doctors/${id(doctorId)}/slots`, { date }),
    },
    appointments: {
      create: <T>(body: unknown, idempotencyKey?: string) =>
        post<T>("/appointments", body, idempotencyKey ? { "idempotency-key": idempotencyKey } : undefined),
      mine: <T>(query: PageQuery = {}) => get<Page<T>>("/appointments/me", query),
      get: <T>(appointmentId: string) => get<T>(`/appointments/${id(appointmentId)}`),
      cancel: <T>(appointmentId: string) =>
        post<T>(`/appointments/${id(appointmentId)}/cancel`),
      reschedule: <T>(appointmentId: string, body: unknown) =>
        post<T>(`/appointments/${id(appointmentId)}/reschedule`, body),
    },
    medicalDocuments: {
      list: <T>(query: PageQuery = {}) => get<Page<T>>("/medical-documents", query),
      upload: <T>(form: FormData) => request<T>("/medical-documents", { method: "POST", body: form }),
      get: <T>(documentId: string) => get<T>(`/medical-documents/${id(documentId)}`),
      requestDownloadUrl: <T>(documentId: string) =>
        post<T>(`/medical-documents/${id(documentId)}/download-url`),
      update: <T>(documentId: string, body: unknown) =>
        patch<T>(`/medical-documents/${id(documentId)}`, body),
      remove: (documentId: string) => del<void>(`/medical-documents/${id(documentId)}`),
    },
    consents: {
      list: <T>(query: PageQuery = {}) => get<Page<T>>("/consents", query),
      recipients: <T>() => get<T>("/consents/recipients"),
      grant: <T>(body: unknown) => post<T>("/consents", body),
      get: <T>(consentId: string) => get<T>(`/consents/${id(consentId)}`),
      revokeAll: <T>() => post<T>("/consents/revoke-all"),
      revoke: <T>(consentId: string) => post<T>(`/consents/${id(consentId)}/revoke`),
      accessLog: <T>(consentId: string, query: PageQuery = {}) =>
        get<Page<T>>(`/consents/${id(consentId)}/access-log`, query),
    },
    accommodations: {
      list: <T>(query: PageQuery & { destination?: string; checkIn?: string; checkOut?: string }) =>
        get<Page<T>>("/accommodations", query),
      get: <T>(propertyId: string) => get<T>(`/accommodations/${id(propertyId)}`),
      availability: <T>(propertyId: string, query: { checkIn: string; checkOut: string }) =>
        get<T>(`/accommodations/${id(propertyId)}/availability`, query),
    },
    accommodationBookings: {
      create: <T>(body: unknown) => post<T>("/accommodation-bookings", body),
      mine: <T>(query: PageQuery = {}) => get<Page<T>>("/accommodation-bookings/me", query),
      get: <T>(bookingId: string) => get<T>(`/accommodation-bookings/${id(bookingId)}`),
    },
    notifications: {
      list: <T>(query: PageQuery = {}) => get<Page<T>>("/notifications", query),
      registerDevice: <T>(token: string) => post<T>("/notifications/devices", { token }),
      markAllRead: <T>() => post<T>("/notifications/read"),
      preferences: <T>() => get<T>("/notifications/preferences"),
      updatePreferences: <T>(body: unknown) => patch<T>("/notifications/preferences", body),
    },
    help: {
      list: <T>() => get<T>("/help"),
    },
    supportTickets: {
      create: <T>(body: unknown) => post<T>("/support-tickets", body),
      listMine: <T>() => get<T>("/support-tickets/me"),
      get: <T>(ticketId: string) => get<T>(`/support-tickets/${id(ticketId)}`),
      reply: <T>(ticketId: string, message: string) => post<T>(`/support-tickets/${id(ticketId)}/messages`, { message }),
    },
    admin: {
      dashboard: <T>() => get<T>("/admin/dashboard"),
      organizations: <T>() => get<T>("/admin/organizations"),
      createHospital: <T>(body: unknown) => post<T>("/admin/organizations/hospitals", body),
      createAccommodation: <T>(body: unknown) => post<T>("/admin/organizations/accommodations", body),
      verificationApplications: <T>() => get<T>("/admin/verification-applications"),
      reviewVerification: <T>(applicationId: string, body: unknown) =>
        patch<T>(`/admin/verification-applications/${id(applicationId)}`, body),
      doctors: <T>() => get<T>("/admin/doctors"),
      reviewDoctor: <T>(doctorId: string, status: "VERIFIED" | "REJECTED") =>
        patch<T>(`/admin/doctors/${id(doctorId)}`, { status }),
      createStaff: <T>(body: unknown) => post<T>("/admin/staff", body),
      staff: <T>() => get<T>("/admin/staff"),
      removeStaff: <T>(membershipId: string) => del<T>(`/admin/staff/${id(membershipId)}`),
      reviews: <T>() => get<T>("/admin/reviews"),
      checkReview: <T>(reviewId: string, status: "PUBLISHED" | "REJECTED") => patch<T>(`/admin/reviews/${id(reviewId)}`, { status }),
      supportTicket: <T>(ticketId: string) => get<T>(`/admin/support-tickets/${id(ticketId)}`),
      replyToTicket: <T>(ticketId: string, message: string) => post<T>(`/admin/support-tickets/${id(ticketId)}/messages`, { message }),
      supportTickets: <T>() => get<T>("/admin/support-tickets"),
      updateSupportTicket: <T>(ticketId: string, body: unknown) =>
        patch<T>(`/admin/support-tickets/${id(ticketId)}`, body),
    },
    provider: {
      dashboard: <T>() => get<T>("/provider/dashboard"),
      appointments: <T>() => get<T>("/provider/appointments"),
      hospital: <T>() => get<T>("/provider/hospital"),
      updateHospital: <T>(body: unknown) => patch<T>("/provider/hospital", body),
      doctors: <T>() => get<T>("/provider/doctors"),
      specialties: <T>() => get<T>("/provider/specialties"),
      lookupDoctor: <T>(hprId: string) => post<T>("/provider/doctors/registry-lookup", { hprId }),
      addDoctor: <T>(body: unknown) => post<T>("/provider/doctors", body),
      updateDoctor: <T>(doctorId: string, body: unknown) => patch<T>(`/provider/doctors/${id(doctorId)}`, body),
      linkDoctorRegistry: <T>(doctorId: string, hprId: string) =>
        post<T>(`/provider/doctors/${id(doctorId)}/registry`, { hprId }),
      slots: <T>(doctorId: string, date: string) => get<T>(`/provider/doctors/${id(doctorId)}/slots`, { date }),
      addSlots: <T>(doctorId: string, body: unknown) => post<T>(`/provider/doctors/${id(doctorId)}/slots`, body),
      closeSlots: <T>(doctorId: string, slotIds: string[]) =>
        post<T>(`/provider/doctors/${id(doctorId)}/slots/close`, { slotIds }),
      records: <T>() => get<T>("/provider/record-access"),
      recordDownloadUrl: <T>(documentId: string) => post<T>(`/provider/records/${id(documentId)}/download-url`),
      updateAppointmentStatus: <T>(appointmentId: string, body: unknown) =>
        patch<T>(`/provider/appointments/${id(appointmentId)}/status`, body),
    },
    property: {
      dashboard: <T>() => get<T>("/property/dashboard"),
      reservations: <T>() => get<T>("/property/reservations"),
      profile: <T>() => get<T>("/property/profile"),
      updateProfile: <T>(body: unknown) => patch<T>("/property/profile", body),
      inventory: <T>() => get<T>("/property/inventory"),
      updateInventory: <T>(body: unknown) => put<T>("/property/inventory", body),
      rates: <T>() => get<T>("/property/rates"),
      updateRate: <T>(body: unknown) => put<T>("/property/rates", body),
      updateReservationStatus: <T>(reservationId: string, body: unknown) =>
        patch<T>(`/property/reservations/${id(reservationId)}/status`, body),
    },
    reviews: {
      create: <T>(body: unknown) => post<T>("/reviews", body),
      mine: <T>() => get<T>("/reviews/me"),
      remove: (reviewId: string) => del<void>(`/reviews/${id(reviewId)}`),
    },
  };
}
