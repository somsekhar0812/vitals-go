/**
 * Types and helpers for the live VitalsGo pilot booking slice.
 *
 * These describe real responses from the VitalsGo API (proxied through Next's
 * /api rewrite to the NestJS backend). The records are clearly-labelled
 * synthetic pilot fixtures: verified in the database for development, but never
 * a real, provider-confirmed booking.
 */

export interface ApiPage<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiAccommodation {
  id: string;
  name: string;
  destination: string;
  description: string;
  category: string;
  maxGuestsPerRoom: number;
  demoInventory: { rooms: number; source: string };
  indicativePricing: { currency: string; nightlyAmount: number | null; source: string; isQuote: boolean };
  isDemo: boolean;
  availabilityStatus?: string;
}

export interface AccommodationBookingRecord {
  id: string;
  reference: string;
  propertyId: string;
  property: { name: string; address: string; city: string };
  roomType: string;
  stay: { checkIn: string; checkOut: string };
  guests: number;
  status: string;
  confirmationStatus: string;
  isDemo: boolean;
  dataSource: string;
  message: string;
}

export function formatPrice(pricing: ApiAccommodation["indicativePricing"]): string {
  if (pricing.nightlyAmount === null) return "Price on request";
  return `${pricing.currency} ${pricing.nightlyAmount.toLocaleString("en-IN")} / night`;
}

export interface NearbyFacility {
  id: string;
  name: string;
  address: string | null;
  location: { lat: number; lng: number } | null;
  distanceMeters: number | null;
  source: string;
  sourceLabel: string;
  verified: boolean;
  bookable: boolean;
  rating: number | null;
  phone: string | null;
}

export interface NearbyFacilitiesResponse {
  items: NearbyFacility[];
  configured: boolean;
  message?: string;
  note?: string;
  sources?: { source: string; label: string }[];
  failedSources?: string[];
}

export function formatDistance(meters: number | null): string {
  if (meters === null) return "";
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export interface PilotHospital {
  isDemo: boolean;
  id: string;
  name: string;
  city: string;
  address: string;
  specialties: string[];
  source: string;
}

export interface PilotHospitalDetail extends PilotHospital {
  phone: string | null;
  email: string | null;
  facilities: string[];
  verificationStatus: string;
}

export interface PilotDoctor {
  id: string;
  name: string;
  specialty: string | null;
  specialtyId: string | null;
  qualifications: string | null;
  source: string;
}

export interface PilotSlot {
  id: string;
  doctorId: string;
  date: string;
  startTime: string;
  endTime: string;
  available: boolean;
  timezone: string;
  source: string;
}

export interface PilotSlotsResponse extends ApiPage<PilotSlot> {
  date: string;
  freshness: string;
  note: string;
}

export interface PilotAppointment {
  id: string;
  reference: string;
  doctorId: string;
  doctorName: string;
  hospitalId: string;
  hospital: { name: string; address: string; city: string };
  slotId: string;
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
  status: string;
  source: string;
  confirmationStatus: string;
  message: string;
  createdAt: string;
  updatedAt: string;
}

/** The IST calendar date, `offsetDays` from today (YYYY-MM-DD). */
export function istDateString(offsetDays = 0): string {
  const now = new Date();
  const istToday = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const base = new Date(`${istToday}T00:00:00+05:30`);
  base.setUTCDate(base.getUTCDate() + offsetDays);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(base);
}

/** A human label for a YYYY-MM-DD date, in IST. */
export function formatPilotDate(date: string): string {
  const parsed = new Date(`${date}T12:00:00+05:30`);
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(parsed);
}

/** The next N selectable pilot dates as {value,label}. */
export function pilotDateOptions(count = 10): { value: string; label: string }[] {
  return Array.from({ length: count }, (_, index) => {
    const value = istDateString(index + 1);
    return { value, label: formatPilotDate(value) };
  });
}

/** A stable idempotency key for a booking attempt (doctor+slot+date). */
export function bookingIdempotencyKey(doctorId: string, slotId: string, date: string): string {
  return `web-${doctorId}-${slotId}-${date}`.replace(/[^A-Za-z0-9_.:-]/g, "").slice(0, 200);
}
