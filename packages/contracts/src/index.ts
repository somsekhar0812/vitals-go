export interface ApiError {
  statusCode: number;
  code: string;
  message: string;
}

export interface PageQuery {
  page?: number;
  limit?: number;
}

export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

export interface PublicAppConfig {
  serviceMode: "foundation" | "demo" | "production";
  apiVersion: 1;
  features: {
    authentication: boolean;
    providerDiscovery: boolean;
    appointmentBooking: boolean;
    accommodationBooking: boolean;
    medicalDocumentStorage: boolean;
  };
}

export interface Profile {
  id: string;
  email: string | null;
  phone: string | null;
  status: string;
  emailVerified?: boolean;
  profile: {
    fullName: string;
    dateOfBirth: string | null;
    language: string;
    emergencyContactName: string | null;
    emergencyContactPhone: string | null;
    accessibilityPreferences: Record<string, unknown> | null;
  } | null;
}

export interface ProfilePatch {
  fullName?: string;
  dateOfBirth?: string | null;
  language?: string;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  accessibilityPreferences?: Record<string, unknown> | null;
}

export type OpaqueId = string;
