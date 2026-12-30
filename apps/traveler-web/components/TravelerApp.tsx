"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ApiClientError, createApiClient } from "@vitalsgo/api-client";
import {
  DEMO_NOTICE,
  doctors,
  hospitals,
} from "@/lib/demo-api";
import type { Profile } from "@vitalsgo/contracts";
import {
  LOCKER_CATEGORIES,
  loadDocs,
  saveDocs,
  loadGrants,
  saveGrants,
  newId as newLockerId,
  formatFileSize,
  expiryFromDuration,
  isGrantActive,
  grantStatusLabel,
  formatDateTime,
  type LockerDoc,
  type LockerGrant,
} from "@/lib/locker";
import {
  loadNotifications,
  saveNotifications,
  markAllRead,
  unreadCount,
  loadPrefs,
  savePrefs,
  type AppNotification,
  type NotificationPrefs,
} from "@/lib/notifications";
import {
  bookingIdempotencyKey,
  formatDistance,
  formatPilotDate,
  istDateString,
  pilotDateOptions,
  formatPrice,
  type ApiPage,
  type ApiAccommodation,
  type AccommodationBookingRecord,
  type NearbyFacility,
  type NearbyFacilitiesResponse,
  type PilotAppointment,
  type PilotDoctor,
  type PilotHospital,
  type PilotHospitalDetail,
  type PilotSlot,
  type PilotSlotsResponse,
} from "@/lib/pilot";

type Tab = "Home" | "Explore" | "My Journey" | "Medical Locker" | "Profile";
type Screen =
  | "welcome" | "onboarding" | "auth" | "profile-setup" | "home" | "explore" | "journey" | "locker" | "profile"
  | "hospital-results" | "hospital-details" | "doctor-profile" | "slots" | "appointment-details" | "booking-review"
  | "booking-confirmation" | "reschedule" | "appointment-detail" | "document-detail" | "share" | "share-revoked"
  | "trip" | "stay-search" | "stay-detail" | "stay-reservation" | "stay-confirmation" | "settings" | "security"
  | "notifications" | "notification-preferences" | "preferences" | "help" | "ticket" | "ticket-detail" | "privacy" | "emergency"
  | "review" | "logout" | "deletion";

type FormStatus = "idle" | "loading" | "success" | "error";
type DemoDates = {
  today: string;
  appointmentLong: string;
  appointmentShort: string;
  appointmentDay: string;
  appointmentMonth: string;
  stayRange: string;
  stayRangeShort: string;
};
type NearbySearch = {
  status: "idle" | "loading" | "success" | "error";
  facilities: NearbyFacility[];
  message: string;
  configured: boolean;
};

function getDemoDates(): DemoDates {
  const timeZone = "Asia/Kolkata";
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(new Date());
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(item => item.type === type)?.value;
  const year = Number(part("year"));
  const month = Number(part("month"));
  const day = Number(part("day"));
  if (![year, month, day].every(Number.isInteger)) throw new Error("Could not determine the current Bengaluru date.");

  const today = new Date(Date.UTC(year, month - 1, day, 12));
  const appointment = new Date(today);
  appointment.setUTCDate(appointment.getUTCDate() + ((3 - appointment.getUTCDay() + 7) % 7 || 7));
  const checkIn = new Date(appointment);
  checkIn.setUTCDate(checkIn.getUTCDate() - 1);
  const checkOut = new Date(appointment);
  checkOut.setUTCDate(checkOut.getUTCDate() + 2);

  const format = (date: Date, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(date);
  const stayCheckIn = format(checkIn, { day: "numeric", month: "short" });
  const stayCheckOut = format(checkOut, { day: "numeric", month: "short" });
  const stayRangeShort = checkIn.getUTCMonth() === checkOut.getUTCMonth()
    ? `${checkIn.getUTCDate()} – ${format(checkOut, { day: "numeric" })} ${format(checkOut, { month: "short" })}`
    : `${stayCheckIn} – ${stayCheckOut}`;

  return {
    today: format(today, { weekday: "long", day: "numeric", month: "long" }).toUpperCase(),
    appointmentLong: format(appointment, { weekday: "long", day: "numeric", month: "long" }),
    appointmentShort: format(appointment, { weekday: "short", day: "numeric", month: "short" }),
    appointmentDay: format(appointment, { day: "numeric" }),
    appointmentMonth: format(appointment, { month: "short" }).toUpperCase(),
    stayRange: `${format(checkIn, { day: "numeric", month: "long" })} – ${format(checkOut, { day: "numeric", month: "long" })}`,
    stayRangeShort,
  };
}

const tabs: { name: Tab; icon: string }[] = [
  { name: "Home", icon: "home" },
  { name: "Explore", icon: "search" },
  { name: "My Journey", icon: "journey" },
  { name: "Medical Locker", icon: "file" },
  { name: "Profile", icon: "profile" },
];

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    cross: <><path d="M12 4v16M4 12h16" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.6" /><path d="m16 16 4 4" /></>,
    heart: <path d="M20.5 8.8c0 4.2-8.5 10-8.5 10s-8.5-5.8-8.5-10A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 8.5 1.8Z" />,
    pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2" /></>,
    calendar: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3v4m8-4v4M4 10h16" /></>,
    file: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v5h5M9 13h6m-6 3h6" /></>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4" /></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
    back: <><path d="m14 6-6 6 6 6" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z" /></>,
    journey: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3v4m8-4v4M4 10h16m3 2h-3m0 0 2-2m-2 2 2 2" /></>,
    profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  };
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {paths[name] ?? paths.cross}
    </svg>
  );
}

function DemoTag() {
  return <span className="demo-tag"><span className="demo-dot" /> Demo data</span>;
}

function Button({
  children, onClick, variant = "primary", type = "button", disabled = false,
}: {
  children: React.ReactNode; onClick?: () => void; variant?: "primary" | "secondary" | "text" | "danger"; type?: "button" | "submit"; disabled?: boolean;
}) {
  return <button className={`button button-${variant}`} type={type} onClick={onClick} disabled={disabled}>{children}</button>;
}

function Field({ label, placeholder, type = "text", required = false, defaultValue, autoComplete, minLength, name, disabled = false }: {
  label: string; placeholder?: string; type?: string; required?: boolean; defaultValue?: string; autoComplete?: string; minLength?: number; name?: string; disabled?: boolean;
}) {
  return <label className="field"><span>{label}{required && <span className="required"> *</span>}</span><input type={type} placeholder={placeholder} required={required} disabled={disabled} pattern={required && type === "text" ? ".*\\S.*" : undefined} title={required && type === "text" ? "Enter at least one non-space character." : undefined} defaultValue={defaultValue} autoComplete={autoComplete} minLength={minLength} name={name} /></label>;
}

function StatusNote({ status, success, error }: { status: FormStatus; success: string; error?: string }) {
  if (status === "loading") return <p className="status status-loading" role="status">Please wait…</p>;
  if (status === "success") return <p className="status status-success" role="status">{success}</p>;
  if (status === "error") return <p className="status status-error" role="alert">{error ?? "Something went wrong. Please try again."}</p>;
  return null;
}

export default function TravelerApp() {
  const api = useMemo(() => createApiClient({
    getAccessToken: () => localStorage.getItem("vitalsgo.accessToken") ?? undefined,
  }), []);
  const [demoDates, setDemoDates] = useState<DemoDates | null>(null);
  const [screen, setScreen] = useState<Screen>("home");
  const [pendingScreen, setPendingScreen] = useState<Screen | null>(null);
  const [tab, setTab] = useState<Tab>("Home");
  const [history, setHistory] = useState<Screen[]>([]);
  const [status, setStatus] = useState<FormStatus>("idle");
  const [careSearch, setCareSearch] = useState("");
  const [staySearch, setStaySearch] = useState("");
  const [nearbySearch, setNearbySearch] = useState<NearbySearch>({
    status: "idle",
    facilities: [],
    message: "",
    configured: true,
  });
  const [nearbyOrigin, setNearbyOrigin] = useState<{ lat: number; lng: number } | null>(null);
  const nearbyCache = useRef<{
    key: string;
    expiresAt: number;
    result: NearbyFacilitiesResponse;
  } | null>(null);
  const [selectedHospital, setSelectedHospital] = useState(hospitals[0]);
  const [selectedDoctor, setSelectedDoctor] = useState(doctors[0]);
  const [selectedSlot, setSelectedSlot] = useState("10:30 AM");
  const [journeyView, setJourneyView] = useState<"upcoming" | "past">("upcoming");
  const [signedIn, setSignedIn] = useState(false);
  const [demoProfileName, setDemoProfileName] = useState("Traveler");
  const [demoProfileEmail, setDemoProfileEmail] = useState("");
  const [profileData, setProfileData] = useState<Profile | null>(null);
  const [accountError, setAccountError] = useState("");
  const [supportTicketId, setSupportTicketId] = useState("");
  const [savedHospitals, setSavedHospitals] = useState<Set<string>>(() => new Set());
  const [authMode, setAuthMode] = useState<"signin" | "register">("signin");
  const [visitReason, setVisitReason] = useState("");
  const [visitNotes, setVisitNotes] = useState("");
  const [largeText, setLargeText] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  // Live VitalsGo pilot booking slice (real API, synthetic fixtures).
  const [pilotStatus, setPilotStatus] = useState<FormStatus>("idle");
  const [pilotHospitals, setPilotHospitals] = useState<PilotHospital[]>([]);
  const [pilotError, setPilotError] = useState("");
  const [selectedApiHospital, setSelectedApiHospital] = useState<PilotHospitalDetail | null>(null);
  const [apiDoctors, setApiDoctors] = useState<PilotDoctor[]>([]);
  const [apiDoctorsStatus, setApiDoctorsStatus] = useState<FormStatus>("idle");
  const [selectedApiDoctor, setSelectedApiDoctor] = useState<PilotDoctor | null>(null);
  const [slotDate, setSlotDate] = useState<string>(() => istDateString(1));
  const [slots, setSlots] = useState<PilotSlot[]>([]);
  const [slotsStatus, setSlotsStatus] = useState<FormStatus>("idle");
  const [selectedSlotId, setSelectedSlotId] = useState<string>("");
  const [bookingReference, setBookingReference] = useState<PilotAppointment | null>(null);
  const [bookingError, setBookingError] = useState("");
  const [journeyStatus, setJourneyStatus] = useState<FormStatus>("idle");
  const [journeyAppointments, setJourneyAppointments] = useState<PilotAppointment[]>([]);
  const [journeyError, setJourneyError] = useState("");
  const [rescheduleTarget, setRescheduleTarget] = useState<PilotAppointment | null>(null);
  const [rescheduleError, setRescheduleError] = useState("");
  // Live accommodation booking slice (real API, synthetic inventory).
  const [stayStatus, setStayStatus] = useState<FormStatus>("idle");
  const [stays, setStays] = useState<ApiAccommodation[]>([]);
  const [stayError, setStayError] = useState("");
  const [selectedApiStay, setSelectedApiStay] = useState<ApiAccommodation | null>(null);
  const [stayCheckIn, setStayCheckIn] = useState<string>(() => istDateString(3));
  const [stayCheckOut, setStayCheckOut] = useState<string>(() => istDateString(5));
  const [stayGuests, setStayGuests] = useState(2);
  const [stayBookingRef, setStayBookingRef] = useState<AccommodationBookingRecord | null>(null);
  const [stayBookingError, setStayBookingError] = useState("");
  const [stayJourney, setStayJourney] = useState<AccommodationBookingRecord[]>([]);
  // Medical Locker (client-side mock; metadata only, no file bytes stored).
  const [lockerDocs, setLockerDocs] = useState<LockerDoc[]>([]);
  const [lockerGrants, setLockerGrants] = useState<LockerGrant[]>([]);
  const [selectedLockerDoc, setSelectedLockerDoc] = useState<LockerDoc | null>(null);
  const [lockerMsg, setLockerMsg] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  // Notifications (client-side mock).
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>({ appointments: true, locker: true, trips: true, product: false });

  useEffect(() => {
    setDemoDates(getDemoDates());
    const token = localStorage.getItem("vitalsgo.accessToken");
    if (!token) return;
    void api.me.get().then(profile => {
      setProfileData(profile);
      setDemoProfileName(profile.profile?.fullName ?? "Traveler");
      setDemoProfileEmail(profile.email ?? "");
      setSignedIn(true);
      setScreen("home");
    }).catch((error: unknown) => {
      localStorage.removeItem("vitalsgo.accessToken");
      setAccountError(error instanceof ApiClientError ? error.message : "Your session could not be restored. Please sign in again.");
      setAuthMode("signin");
      setScreen("auth");
    });
  }, [api]);

  useEffect(() => {
    if (screen === "explore" && pilotStatus === "idle") void loadPilotHospitals();
    if ((screen === "journey" || screen === "trip") && signedIn) { void loadJourney(); void loadStayJourney(); }
    if (screen === "stay-search" && stayStatus === "idle") void loadStays();
    if (screen === "locker" && lockerDocs.length === 0) { setLockerDocs(loadDocs()); setLockerGrants(loadGrants()); }
    if (notifications.length === 0) { setNotifications(loadNotifications()); setNotifPrefs(loadPrefs()); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, signedIn]);

  const go = (next: Screen) => {
    setStatus("idle");
    const primary = ["home", "explore", "journey", "locker", "profile"].includes(next);
    setHistory(items => primary ? [] : next !== screen ? [...items, screen] : items);
    if (next === "home" || next === "explore" || next === "journey" || next === "locker" || next === "profile") {
      const matchingTab: Record<string, Tab> = { home: "Home", explore: "Explore", journey: "My Journey", locker: "Medical Locker", profile: "Profile" };
      setTab(matchingTab[next]);
    }
    setScreen(next);
  };
  const openSecondary = (next: Screen) => {
    setStatus("idle");
    go(next);
  };
  const openNotifications = () => {
    const updated = markAllRead(notifications);
    setNotifications(updated);
    saveNotifications(updated);
    openSecondary("notifications");
  };
  // Guests may browse freely; personal screens and booking require sign-in.
  const requireAuth = (target: Screen) => {
    if (signedIn) { go(target); return; }
    setPendingScreen(target);
    setAuthMode("signin");
    setAccountError("");
    go("auth");
  };
  const submit = (event: React.FormEvent<HTMLFormElement>, destination?: Screen) => {
    event.preventDefault();
    setStatus("loading");
    window.setTimeout(() => {
      setStatus("success");
      if (destination) window.setTimeout(() => {
        if (destination === "home") setSignedIn(true);
        go(destination);
      }, 650);
    }, 500);
  };
  const authenticate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("loading");
    setAccountError("");
    const values = new FormData(event.currentTarget);
    const email = String(values.get("authEmail") ?? "").trim();
    const password = String(values.get("authPassword") ?? "");
    try {
      const session = authMode === "register"
        ? await api.auth.register<{
          accessToken: string;
          user: { email: string | null; profile: { fullName: string } | null };
        }>({
          fullName: String(values.get("authName") ?? "").trim(),
          email,
          password,
        })
        : await api.auth.login<{
          accessToken: string;
          user: { email: string | null; profile: { fullName: string } | null };
        }>({ email, password });
      localStorage.setItem("vitalsgo.accessToken", session.accessToken);
      setDemoProfileName(session.user.profile?.fullName ?? "Traveler");
      setDemoProfileEmail(session.user.email ?? email);
      setProfileData(await api.me.get());
      setSignedIn(true);
      setStatus("success");
      const dest = pendingScreen ?? (authMode === "register" ? "profile-setup" : "home");
      setPendingScreen(null);
      go(dest);
    } catch (error) {
      setStatus("error");
      setAccountError(error instanceof ApiClientError
        ? error.message
        : "VitalsGo could not be reached. Check the API is running and try again.");
    }
  };
  const completeProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("loading");
    setAccountError("");
    const values = new FormData(event.currentTarget);
    const name = String(values.get("profileName") ?? "").trim();
    const dateOfBirth = String(values.get("dateOfBirth") ?? "");
    const emergencyContactName = String(values.get("emergencyContactName") ?? "").trim();
    const emergencyContactPhone = String(values.get("emergencyContactPhone") ?? "").trim();
    const language = ({
      English: "en",
      "हिन्दी": "hi",
      "ಕನ್ನಡ": "kn",
      "தமிழ்": "ta",
    } as const)[String(values.get("language") ?? "English") as "English" | "हिन्दी" | "ಕನ್ನಡ" | "தமிழ்"];
    try {
      const profile = await api.me.update({
        fullName: name,
        ...(dateOfBirth ? { dateOfBirth } : {}),
        language,
        ...(emergencyContactName ? { emergencyContactName } : {}),
        ...(emergencyContactPhone ? { emergencyContactPhone } : {}),
      });
      setProfileData(profile);
      setDemoProfileName(profile.profile?.fullName ?? name);
      setStatus("success");
      go("home");
    } catch (error) {
      setStatus("error");
      setAccountError(error instanceof ApiClientError
        ? error.message
        : "Your profile could not be saved. Check your connection and try again.");
    }
  };
  const saveSettings = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("loading");
    setAccountError("");
    const values = new FormData(event.currentTarget);
    const name = String(values.get("fullName") ?? "").trim();
    const languageLabel = String(values.get("language") ?? "English");
    const languageCodes: Record<string, string> = {
      English: "en",
      "हिन्दी": "hi",
      "ಕನ್ನಡ": "kn",
      "தமிழ்": "ta",
    };
    try {
      const updatedProfile = await api.me.update({
        fullName: name,
        language: languageCodes[languageLabel] ?? "en",
        emergencyContactName: String(values.get("emergencyContactName") ?? "").trim() || null,
        emergencyContactPhone: String(values.get("emergencyContactPhone") ?? "").trim() || null,
        accessibilityPreferences: { largeText, reduceMotion, highContrast },
      });
      setProfileData(updatedProfile);
      setDemoProfileName(updatedProfile.profile?.fullName ?? name);
      setStatus("success");
    } catch (error) {
      setStatus("error");
      setAccountError(error instanceof ApiClientError ? error.message : "Your profile could not be saved.");
    }
  };
  const createSupportTicket = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("loading");
    setAccountError("");
    const values = new FormData(event.currentTarget);
    try {
      const ticket = await api.supportTickets.create<{ id: string }>({
        subject: String(values.get("topic") ?? "Support request"),
        message: String(values.get("message") ?? "").trim(),
      });
      setSupportTicketId(ticket.id);
      setStatus("success");
      go("ticket-detail");
    } catch (error) {
      setStatus("error");
      setAccountError(error instanceof ApiClientError
        ? error.message
        : "Your support request could not be sent. Check your connection and try again.");
    }
  };
  const signOut = async () => {
    setStatus("loading");
    try {
      await api.auth.logout();
    } catch (error) {
      if (!(error instanceof ApiClientError && error.statusCode === 401)) {
        setAccountError("Could not confirm sign-out with the server. Please try again.");
        setStatus("error");
        return;
      }
    }
    localStorage.removeItem("vitalsgo.accessToken");
    setSignedIn(false);
    setDemoProfileName("Traveler");
    setDemoProfileEmail("");
    go("welcome");
  };
  const findNearbyCare = () => {
    if (!navigator.geolocation) {
      setNearbySearch({ status: "error", facilities: [], configured: true, message: "Location access is not available in this browser." });
      return;
    }

    setNearbySearch({ status: "loading", facilities: [], message: "", configured: true });
    navigator.geolocation.getCurrentPosition(async position => {
      try {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        setNearbyOrigin({ lat: latitude, lng: longitude });
        const cacheKey = `${latitude.toFixed(3)},${longitude.toFixed(3)}`;
        const cached = nearbyCache.current;
        const apply = (result: NearbyFacilitiesResponse) => setNearbySearch({
          status: "success",
          facilities: result.items,
          configured: result.configured,
          message: result.configured
            ? (result.items.length === 0 ? "No hospitals were found near your location." : (result.note ?? ""))
            : (result.message ?? "Nearby search is not configured yet."),
        });
        if (cached?.key === cacheKey && cached.expiresAt > Date.now()) {
          apply(cached.result);
          return;
        }
        const result = await api.nearby.facilities<NearbyFacilitiesResponse>({
          lat: latitude,
          lng: longitude,
          radiusMeters: 7500,
        });
        nearbyCache.current = { key: cacheKey, expiresAt: Date.now() + 5 * 60_000, result };
        apply(result);
      } catch (error) {
        setNearbySearch({
          status: "error",
          facilities: [],
          configured: true,
          message: error instanceof ApiClientError ? error.message : "Nearby hospital search failed. Please try again.",
        });
      }
    }, error => {
      const message = error.code === error.PERMISSION_DENIED
        ? "Location permission was denied. Allow location access in your browser and try again."
        : error.code === error.TIMEOUT
          ? "Your location could not be determined in time. Please try again."
          : "Your location could not be determined. Please check your device settings.";
      setNearbySearch({ status: "error", facilities: [], configured: true, message });
    }, { enableHighAccuracy: false, maximumAge: 300_000, timeout: 12_000 });
  };
  const loadPilotHospitals = async () => {
    setPilotStatus("loading");
    setPilotError("");
    try {
      const page = await api.hospitals.list<PilotHospital>({ limit: 50 }) as unknown as ApiPage<PilotHospital>;
      setPilotHospitals(page.items);
      setPilotStatus("success");
    } catch (error) {
      setPilotStatus("error");
      setPilotError(error instanceof ApiClientError ? error.message : "Pilot hospitals could not be loaded. Is the VitalsGo API running?");
    }
  };
  const openPilotHospital = async (hospital: PilotHospital) => {
    setSelectedApiDoctor(null);
    setApiDoctors([]);
    go("hospital-details");
    setApiDoctorsStatus("loading");
    try {
      const [detail, doctorsPage] = await Promise.all([
        api.hospitals.get<PilotHospitalDetail>(hospital.id),
        api.hospitals.doctors<PilotDoctor>(hospital.id, { limit: 50 }) as unknown as Promise<ApiPage<PilotDoctor>>,
      ]);
      setSelectedApiHospital(detail);
      setApiDoctors(doctorsPage.items);
      setApiDoctorsStatus("success");
    } catch (error) {
      setSelectedApiHospital({ ...hospital, phone: null, email: null, facilities: [], verificationStatus: "VERIFIED" });
      setApiDoctorsStatus("error");
      setPilotError(error instanceof ApiClientError ? error.message : "This hospital's care team could not be loaded.");
    }
  };
  const openPilotDoctor = (doctor: PilotDoctor) => {
    setSelectedApiDoctor(doctor);
    setSelectedSlotId("");
    go("doctor-profile");
  };
  const loadSlots = async (doctorId: string, date: string) => {
    setSlotsStatus("loading");
    setSelectedSlotId("");
    try {
      const response = await api.doctors.slots<PilotSlot>(doctorId, date) as unknown as PilotSlotsResponse;
      setSlots(response.items);
      setSlotsStatus("success");
    } catch (error) {
      setSlots([]);
      setSlotsStatus("error");
      setBookingError(error instanceof ApiClientError ? error.message : "Availability could not be loaded.");
    }
  };
  const openSlots = async () => {
    if (!selectedApiDoctor) return;
    go("slots");
    await loadSlots(selectedApiDoctor.id, slotDate);
  };
  const changeSlotDate = async (date: string) => {
    setSlotDate(date);
    if (selectedApiDoctor) await loadSlots(selectedApiDoctor.id, date);
  };
  const confirmPilotBooking = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedApiDoctor || !selectedSlotId) return;
    if (!signedIn) { requireAuth("booking-review"); return; }
    setStatus("loading");
    setBookingError("");
    try {
      const appointment = await api.appointments.create<PilotAppointment>(
        {
          doctorId: selectedApiDoctor.id,
          slotId: selectedSlotId,
          date: slotDate,
          ...(visitReason.trim() ? { reason: visitReason.trim() } : {}),
          ...(visitNotes.trim() ? { notes: visitNotes.trim() } : {}),
        },
        bookingIdempotencyKey(selectedApiDoctor.id, selectedSlotId, slotDate),
      );
      setBookingReference(appointment);
      setStatus("success");
      go("booking-confirmation");
    } catch (error) {
      setStatus("error");
      setBookingError(error instanceof ApiClientError ? error.message : "Your request could not be submitted. Please try again.");
    }
  };
  const loadJourney = async () => {
    setJourneyStatus("loading");
    setJourneyError("");
    try {
      const page = await api.appointments.mine<PilotAppointment>({ limit: 50 }) as unknown as ApiPage<PilotAppointment>;
      setJourneyAppointments(page.items);
      setJourneyStatus("success");
    } catch (error) {
      setJourneyStatus("error");
      setJourneyError(error instanceof ApiClientError ? error.message : "Your appointments could not be loaded.");
    }
  };
  const startReschedule = async (appointment: PilotAppointment) => {
    setRescheduleTarget(appointment);
    setRescheduleError("");
    setSelectedApiDoctor({ id: appointment.doctorId, name: appointment.doctorName, specialty: null, specialtyId: null, qualifications: null, source: "postgresql" });
    setSlotDate(appointment.date);
    go("reschedule");
    await loadSlots(appointment.doctorId, appointment.date);
  };
  const confirmReschedule = async () => {
    if (!rescheduleTarget || !selectedSlotId) return;
    setStatus("loading");
    setRescheduleError("");
    try {
      await api.appointments.reschedule(rescheduleTarget.id, { slotId: selectedSlotId, date: slotDate });
      setStatus("success");
      setRescheduleTarget(null);
      await loadJourney();
      go("journey");
    } catch (error) {
      setStatus("error");
      setRescheduleError(error instanceof ApiClientError ? error.message : "The appointment could not be rescheduled. Please pick another time.");
    }
  };
  const cancelPilotAppointment = async (appointmentId: string, confirmed: boolean) => {
    if (confirmed && !window.confirm("Cancel this confirmed appointment? The slot will be released.")) return;
    setJourneyStatus("loading");
    try {
      await api.appointments.cancel(appointmentId);
      await loadJourney();
    } catch (error) {
      setJourneyStatus("error");
      setJourneyError(error instanceof ApiClientError ? error.message : "The appointment could not be cancelled.");
    }
  };
  const loadStays = async () => {
    setStayStatus("loading");
    setStayError("");
    try {
      const page = await api.accommodations.list<ApiAccommodation>({ limit: 50 }) as unknown as ApiPage<ApiAccommodation>;
      setStays(page.items);
      setStayStatus("success");
    } catch (error) {
      setStayStatus("error");
      setStayError(error instanceof ApiClientError ? error.message : "Stays could not be loaded. Is the VitalsGo API running?");
    }
  };
  const loadStayJourney = async () => {
    try {
      const page = await api.accommodationBookings.mine<AccommodationBookingRecord>({ limit: 50 }) as unknown as ApiPage<AccommodationBookingRecord>;
      setStayJourney(page.items);
    } catch {
      // Non-fatal: the appointments list is the primary My Journey content.
    }
  };
  const openStay = async (stay: ApiAccommodation) => {
    setSelectedApiStay(stay);
    go("stay-detail");
    try {
      const detail = await api.accommodations.get<ApiAccommodation>(stay.id);
      setSelectedApiStay(detail);
    } catch {
      // Keep the list record if the detail fetch fails.
    }
  };
  const confirmStayBooking = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedApiStay) return;
    if (!signedIn) { requireAuth("stay-reservation"); return; }
    setStatus("loading");
    setStayBookingError("");
    try {
      const booking = await api.accommodationBookings.create<AccommodationBookingRecord>({
        propertyId: selectedApiStay.id,
        checkIn: stayCheckIn,
        checkOut: stayCheckOut,
        guests: stayGuests,
      });
      setStayBookingRef(booking);
      setStatus("success");
      go("stay-confirmation");
    } catch (error) {
      setStatus("error");
      setStayBookingError(error instanceof ApiClientError ? error.message : "Your stay request could not be submitted.");
    }
  };
  const handleLockerUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow re-selecting the same file
    if (!file) return;
    const doc: LockerDoc = {
      id: newLockerId(),
      name: file.name,
      category: "Other",
      sizeLabel: formatFileSize(file.size),
      addedAt: new Date().toISOString(),
      note: "Added in this browser (demo).",
    };
    setLockerDocs(prev => { const next = [doc, ...prev]; saveDocs(next); return next; });
    setLockerMsg(`Added "${file.name}" to your demo locker. The file itself is not uploaded or stored on any server.`);
  };
  const updateDocCategory = (docId: string, category: string) => {
    setLockerDocs(prev => {
      const next = prev.map(d => (d.id === docId ? { ...d, category } : d));
      saveDocs(next);
      return next;
    });
    setSelectedLockerDoc(prev => (prev && prev.id === docId ? { ...prev, category } : prev));
  };
  const removeLockerDoc = (docId: string) => {
    setLockerDocs(prev => { const next = prev.filter(d => d.id !== docId); saveDocs(next); return next; });
    setLockerGrants(prev => { const next = prev.filter(g => g.documentId !== docId); saveGrants(next); return next; });
    setLockerMsg("Removed from your demo locker.");
    go("locker");
  };
  const createGrant = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedLockerDoc) return;
    const values = new FormData(event.currentTarget);
    const recipient = String(values.get("recipient") ?? "").trim();
    const purpose = String(values.get("purpose") ?? "");
    const duration = String(values.get("duration") ?? "7 days");
    if (!recipient) return;
    const grant: LockerGrant = {
      id: newLockerId(),
      documentId: selectedLockerDoc.id,
      recipient,
      purpose,
      createdAt: new Date().toISOString(),
      expiresAt: expiryFromDuration(duration),
    };
    setLockerGrants(prev => { const next = [grant, ...prev]; saveGrants(next); return next; });
    setLockerMsg(`Shared "${selectedLockerDoc.name}" with ${recipient} until ${formatDateTime(grant.expiresAt)}. This is a demo grant — no document actually leaves your browser.`);
    go("document-detail");
  };
  const revokeGrant = (grantId: string) => {
    setLockerGrants(prev => {
      const next = prev.map(g => (g.id === grantId ? { ...g, revokedAt: new Date().toISOString() } : g));
      saveGrants(next);
      return next;
    });
    setLockerMsg("Access revoked. VitalsGo would stop future access, but cannot recall copies already downloaded.");
  };
  const startApp = () => { setAuthMode("register"); go("auth"); };
  const back = () => {
    const target = history.at(-1);
    if (!target) return go(signedIn ? "home" : "welcome");
    setHistory(items => items.slice(0, -1));
    setStatus("idle");
    setScreen(target);
  };

  const topbar = (
    <header className="topbar">
      <button className="brand" onClick={() => go("home")} aria-label="VitalsGo home">
        <span className="brand-mark"><Icon name="cross" size={22} /></span>
        <span>vitals<span className="brand-go">go</span></span>
      </button>
      {signedIn && <div className="topbar-right"><button className="icon-button notif-button" aria-label={`Notifications${unreadCount(notifications) > 0 ? ` (${unreadCount(notifications)} unread)` : ""}`} onClick={openNotifications}><Icon name="bell" />{unreadCount(notifications) > 0 && <span className="notif-badge">{unreadCount(notifications)}</span>}</button><button className="avatar" onClick={() => go("profile")} aria-label="Open profile">{demoProfileName.trim().charAt(0).toUpperCase()}</button></div>}
      {!signedIn && <button className="button button-secondary topbar-signin" onClick={() => { setAuthMode("signin"); setAccountError(""); go("auth"); }}>Sign in</button>}
    </header>
  );

  const navigation = (
    <nav className="bottom-nav" aria-label="Main navigation">
      {tabs.map(item => <button key={item.name} className={`nav-item ${tab === item.name ? "active" : ""}`} onClick={() => { const target = ({ Home: "home", Explore: "explore", "My Journey": "journey", "Medical Locker": "locker", Profile: "profile" } as const)[item.name]; if (target === "home" || target === "explore") go(target); else requireAuth(target); }} aria-label={item.name} title={item.name} aria-current={tab === item.name ? "page" : undefined}>
        <Icon name={item.icon} size={22} />
      </button>)}
    </nav>
  );

  const pageHeader = (title: string, subtitle?: string, showDemo = true) => <div className="page-heading"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{showDemo && <DemoTag />}</div>;
  const clearSearch = (updateSearch: (value: string) => void) => {
    updateSearch("");
    setStatus("idle");
  };
  const searchBox = (placeholder: string, value: string, onChange: (value: string) => void) => <label className="search-box"><Icon name="search" /><input value={value} onChange={e => { setStatus("idle"); onChange(e.target.value); }} placeholder={placeholder} aria-label={placeholder} /><button type="button" aria-label="Clear search" onClick={() => clearSearch(onChange)}>×</button></label>;

  const hospitalCard = (hospital: typeof hospitals[number]) => {
    const isSaved = savedHospitals.has(hospital.id);
    return <article key={hospital.id} className="provider-card">
      <div className={`provider-art ${hospital.image}`}><span className="art-cross"><Icon name="cross" size={26} /></span><button className={`save-button ${isSaved ? "saved" : ""}`} aria-label={isSaved ? "Remove saved hospital" : "Save hospital"} aria-pressed={isSaved} onClick={() => setSavedHospitals(previous => {
        const next = new Set(previous);
        if (next.has(hospital.id)) next.delete(hospital.id);
        else next.add(hospital.id);
        return next;
      })}>{isSaved ? "♥" : "♡"}</button></div>
      <div className="provider-content"><div className="card-title-row"><h3>{hospital.name}</h3><span className="rating">★ {hospital.rating}</span></div><p>{hospital.specialty} <span className="separator">·</span> {hospital.location}</p><div className="tag-row"><span>Demo listing · not provider verified</span><span>{hospital.reviews} sample reviews</span></div><Button variant="secondary" onClick={() => { setSelectedHospital(hospital); go("hospital-details"); }}>View hospital <Icon name="arrow" size={17} /></Button></div>
    </article>;
  };
  const doctorCard = (doctor: typeof doctors[number]) => <article key={doctor.id} className="provider-card">
    <div className="provider-art doctor-art"><span className="doctor-avatar search-doctor-avatar">{doctor.name.split(" ").at(-1)?.[0]}</span><span className="demo-tag">Demo profile</span></div>
    <div className="provider-content"><div className="card-title-row"><h3>{doctor.name}</h3><span className="rating">★ {doctor.rating}</span></div><p>{doctor.specialty} <span className="separator">·</span> {doctor.experience}</p><div className="tag-row"><span>Synthetic doctor profile</span></div><Button variant="secondary" onClick={() => { setSelectedDoctor(doctor); go("doctor-profile"); }}>View doctor <Icon name="arrow" size={17} /></Button></div>
  </article>;

  const matchingHospitals = hospitals.filter(h => `${h.name} ${h.specialty}`.toLowerCase().includes(careSearch.toLowerCase()));
  const matchingDoctors = careSearch.trim() ? doctors.filter(d => `${d.name} ${d.specialty}`.toLowerCase().includes(careSearch.toLowerCase())) : [];

  let content: React.ReactNode;
  switch (screen) {
    case "welcome":
      content = <main className="welcome-shell"><div className="welcome-copy"><span className="eyebrow">CARE MADE PERSONAL</span><h1>Feel at home<br />in your health journey.</h1><p>Thoughtful healthcare travel, with the details that matter all in one place.</p><div className="welcome-bullets"><span><Icon name="check" size={17} /> Find care that feels right</span><span><Icon name="check" size={17} /> Keep your health close</span><span><Icon name="check" size={17} /> Plan your stay with ease</span></div><Button onClick={() => go("onboarding")}>Get started <Icon name="arrow" size={18} /></Button><p className="signin-prompt">Already have an account? <button className="inline-link" onClick={() => { setAuthMode("signin"); go("auth"); }}>Sign in</button></p></div><div className="welcome-visual"><div className="sun-shape" /><div className="welcome-card"><div className="welcome-card-top"><span className="welcome-card-icon"><Icon name="heart" size={23} /></span><span className="mini-pill">YOUR CARE, CONNECTED</span></div><h2>A little more ease,<br />at every step.</h2><div className="journey-line"><span>Discover</span><i /><span>Prepare</span><i /><span>Feel better</span></div></div><div className="float-pill"><span>✦</span> Made for your journey</div></div><p className="disclaimer">{DEMO_NOTICE}</p></main>;
      break;
    case "onboarding":
      content = <main className="center-page"><div className="onboarding-illustration"><div className="round-icon"><Icon name="heart" size={30} /></div><span className="orbit orbit-one">✦</span><span className="orbit orbit-two">+</span></div><span className="eyebrow">A CALMER WAY TO GET CARE</span><h1>Everything you need,<br />in one thoughtful place.</h1><p>Create an account to find nearby providers and manage your care journey.</p><div className="onboarding-dots"><b /><i /><i /></div><div className="center-actions"><Button onClick={() => { setAuthMode("register"); go("auth"); }}>Create an account <Icon name="arrow" size={18} /></Button><Button variant="text" onClick={() => { setAuthMode("signin"); go("auth"); }}>Sign in</Button></div></main>;
      break;
    case "auth":
      content = <main className="auth-layout"><div className="auth-aside"><span className="eyebrow">WELCOME TO VITALSGO</span><h1>Care starts with<br />feeling supported.</h1><p>Your next step, made simpler.</p><span className="auth-heart"><Icon name="cross" size={44} /></span></div>      <form className="form-card" onSubmit={authenticate}><span className="eyebrow">YOUR ACCOUNT</span><h2>{authMode === "register" ? "Create your account" : "Sign in to VitalsGo"}</h2><p className="muted">Your account is securely managed by VitalsGo.</p>{authMode === "register" && <Field label="Full name" name="authName" placeholder="Your name" required autoComplete="name" />}<Field label="Email address" name="authEmail" type="email" placeholder="you@example.com" required autoComplete="email" /><Field label="Password" name="authPassword" type="password" placeholder="At least 12 characters" required minLength={12} autoComplete={authMode === "register" ? "new-password" : "current-password"} /><label className="checkbox-line"><input type="checkbox" required /> I agree to the <button type="button" className="inline-link" onClick={() => go("privacy")}>privacy notice</button></label><StatusNote status={status} success="Account ready." error={accountError || "Sign-in failed. Check your details and try again."} /><Button type="submit" disabled={status === "loading"}>{status === "loading" ? "Please wait…" : authMode === "register" ? "Create account" : "Sign in"}</Button><button type="button" className="inline-link center-link" onClick={() => { setAuthMode(authMode === "signin" ? "register" : "signin"); setStatus("idle"); setAccountError(""); }}>{authMode === "signin" ? "Create an account" : "Already have an account? Sign in"}</button>{authMode === "signin" && <button type="button" className="inline-link center-link" onClick={() => setStatus("error")}>Forgot password?</button>}<p className="fine-print">Passwords are stored as hashes by the VitalsGo API. Use at least 12 characters.</p></form></main>;
      break;
    case "profile-setup":
      content = <main className="main-content narrow">{pageHeader("Complete your profile", "Save the details needed to personalise your care journey.")}<form className="stack-form" onSubmit={completeProfile}><Field label="Full name" name="profileName" placeholder="Your name" defaultValue={demoProfileName} required autoComplete="name" /><Field label="Date of birth" name="dateOfBirth" type="date" /><label className="field"><span>Preferred language</span><select name="language" defaultValue="English"><option>English</option><option>हिन्दी</option><option>ಕನ್ನಡ</option><option>தமிழ்</option></select></label><StatusNote status={status} success="Your profile has been saved." error={accountError || "Your profile could not be saved."} /><Button type="submit" disabled={status === "loading"}>{status === "loading" ? "Saving…" : "Save profile and continue"}</Button></form></main>;
      break;
    case "home":
      content = <main className="main-content"><section className="hero-home"><div><span className="eyebrow">{demoDates?.today ?? "YOUR CARE JOURNEY"}</span><h1>A little care goes<br className="mobile-break" /> a long way, {demoProfileName.trim().split(/\s+/)[0] || "there"}.</h1><p>Let's make your next health step feel simpler.</p><Button onClick={() => go("explore")}>Find care <Icon name="arrow" size={18} /></Button></div><div className="hero-art" aria-hidden="true"><div className="hero-sun" /><div className="hero-plant">✳</div><div className="hero-heart"><Icon name="cross" size={38} /></div><span className="art-spark">✦</span></div></section><div className="notice-strip"><span className="notice-icon"><Icon name="shield" size={18} /></span><span>{DEMO_NOTICE}</span></div><div className="section-heading"><div><span className="eyebrow">YOUR NEXT STEPS</span><h2>Here for your journey</h2></div><button className="inline-link" onClick={() => go("journey")}>View all <Icon name="arrow" size={15} /></button></div><div className="action-grid"><button className="action-card teal-card" onClick={() => go("explore")}><span className="action-icon"><Icon name="search" /></span><span><b>Find a hospital</b><small>Explore care near you</small></span><Icon name="arrow" size={17} /></button><button className="action-card peach-card" onClick={() => go("locker")}><span className="action-icon"><Icon name="file" /></span><span><b>Your medical locker</b><small>Keep records together</small></span><Icon name="arrow" size={17} /></button><button className="action-card lilac-card" onClick={() => go("trip")}><span className="action-icon"><Icon name="pin" /></span><span><b>Plan your trip</b><small>Stay close to your care</small></span><Icon name="arrow" size={17} /></button></div><section className="upcoming-card"><div className="section-heading compact"><div><span className="eyebrow">A LITTLE REMINDER</span><h2>Your care, at your pace</h2></div><span className="reminder-icon">☼</span></div><p>Good care is a journey. Keep what you need close, and take the next step when you’re ready.</p><Button variant="text" onClick={() => go("help")}>How VitalsGo works <Icon name="arrow" size={16} /></Button></section></main>;
      break;
    case "explore":
    case "hospital-results":
      content = <main className="main-content">
        {pageHeader(screen === "explore" ? "Find care near you" : "Care near you", "Real nearby hospitals by your location, plus bookable VitalsGo pilot hospitals.", false)}
        <section className="nearby-search">
          <div>
            <h2>Hospitals near you</h2>
            <p>Real hospitals from Google Places within ~7.5 km. Your location is shared only after you choose to search. Listings are not VitalsGo-verified and are not bookable in-app.</p>
          </div>
          <Button onClick={findNearbyCare} disabled={nearbySearch.status === "loading"}>
            {nearbySearch.status === "loading" ? "Finding nearby hospitals…" : "Use my location"}
          </Button>
          <div className="search-panel">{searchBox("Filter hospitals by name", careSearch, setCareSearch)}</div>
          {nearbySearch.status === "error" && <p className="status status-error" role="alert">{nearbySearch.message}</p>}
          {nearbySearch.status === "loading" && <p className="status status-loading" role="status">Looking for hospitals within 7.5 km…</p>}
          {nearbySearch.status === "success" && !nearbySearch.configured && (
            <p className="status status-warning" role="status">{nearbySearch.message}</p>
          )}
          {nearbySearch.status === "success" && nearbySearch.configured && nearbyOrigin && nearbySearch.facilities.some(f => f.location) && (
            <img className="nearby-map" alt="Map of nearby hospitals" loading="lazy"
              onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
              src={`/api/nearby/staticmap?lat=${nearbyOrigin.lat}&lng=${nearbyOrigin.lng}&markers=${encodeURIComponent(nearbySearch.facilities.filter(f => f.location).map(f => `${f.location!.lat},${f.location!.lng}`).join(";"))}`} />
          )}
          {nearbySearch.status === "success" && nearbySearch.configured && (
            <div className="nearby-results" aria-live="polite">
              {(() => {
                const matches = nearbySearch.facilities.filter(f => `${f.name} ${f.address ?? ""}`.toLowerCase().includes(careSearch.toLowerCase()));
                if (nearbySearch.facilities.length === 0) return <p className="nearby-results-heading">No hospitals were found within 7.5 km of your location.</p>;
                return <>
                  <p className="nearby-results-heading">{nearbySearch.facilities.length} hospital{nearbySearch.facilities.length === 1 ? "" : "s"} within 7.5 km.</p>
                  {matches.map(f => (
                    <article className="nearby-provider" key={f.id}>
                      <div className="nearby-provider-heading">
                        <h3>{f.name}</h3>
                        {f.distanceMeters !== null && <span>{formatDistance(f.distanceMeters)}</span>}
                      </div>
                      {f.address && <p>{f.address}</p>}
                      {(f.rating !== null || f.phone) && <p>{[f.rating !== null ? `★ ${f.rating}` : null, f.phone].filter(Boolean).join(" · ")}</p>}
                      <small>Listing from {f.sourceLabel} · not independently verified by VitalsGo · not bookable in-app</small>
                    </article>
                  ))}
                  {matches.length === 0 && <p>No hospitals match that filter.</p>}
                </>;
              })()}
            </div>
          )}
        </section>
        <section className="nearby-search">
          <div>
            <h2>VitalsGo pilot hospitals · Mumbai</h2>
            <p>Verified sample listings served by the VitalsGo API. These are synthetic development records — not real, provider-confirmed facilities — and you can complete a demo booking request against them.</p>
          </div>
          {pilotStatus === "loading" && <p className="status status-loading" role="status">Loading pilot hospitals…</p>}
          {pilotStatus === "error" && (
            <div>
              <p className="status status-error" role="alert">{pilotError}</p>
              <Button variant="secondary" onClick={() => void loadPilotHospitals()}>Try again</Button>
            </div>
          )}
          {pilotStatus === "success" && pilotHospitals.length === 0 && (
            <p>No pilot hospitals are loaded. Run the API seed to add synthetic fixtures.</p>
          )}
          {pilotStatus === "success" && pilotHospitals.length > 0 && (
            <div className="nearby-results" aria-live="polite">
              {pilotHospitals
                .filter(h => `${h.name} ${h.city} ${h.specialties.join(" ")}`.toLowerCase().includes(careSearch.toLowerCase()))
                .map(hospital => (
                  <article className="nearby-provider" key={hospital.id}>
                    <div className="nearby-provider-heading">
                      <h3>{hospital.name}</h3>
                      <span className="demo-tag"><span className="demo-dot" /> Sample</span>
                    </div>
                    <p>{[hospital.address, hospital.city].filter(Boolean).join(", ")}</p>
                    {hospital.specialties.length > 0 && <p>Specialties: {hospital.specialties.join(", ")}</p>}
                    <small>Synthetic pilot record · verified in the development database · not a real facility</small>
                    <div style={{ marginTop: "0.75rem" }}>
                      <Button variant="secondary" onClick={() => void openPilotHospital(hospital)}>View hospital & book <Icon name="arrow" size={16} /></Button>
                    </div>
                  </article>
                ))}
            </div>
          )}
        </section>
        <div className="results-header"><span>Nearby listings are shown only after a location search.</span><button className="inline-link" onClick={() => go("stay-search")}>Need a place to stay? <Icon name="arrow" size={15} /></button></div>
        {nearbySearch.status !== "success" && <p className="fine-print">No sample providers are substituted into the nearby search. Nearby listings come from Google Places and depend on coverage in your area.</p>}
      </main>;
      break;
    case "hospital-details":
      content = <main className="main-content narrow"><button className="back-link" onClick={() => go("explore")}><Icon name="back" size={16} /> Back to search</button>
        <div className="detail-title-row"><div><span className="eyebrow">SYNTHETIC PILOT PROVIDER · VITALSGO API</span><h1>{selectedApiHospital?.name ?? "Hospital"}</h1><p>{[selectedApiHospital?.address, selectedApiHospital?.city].filter(Boolean).join(", ")}</p></div><DemoTag /></div>
        {selectedApiHospital && (selectedApiHospital.phone || selectedApiHospital.email) && <p className="body-copy">{[selectedApiHospital.phone, selectedApiHospital.email].filter(Boolean).join(" · ")}</p>}
        <div className="info-card"><h3>Specialties & facilities</h3><div className="tag-row">{(selectedApiHospital?.specialties ?? []).map(s => <span key={s}>{s}</span>)}{(selectedApiHospital?.facilities ?? []).map(f => <span key={f}>{f}</span>)}</div><p className="fine-print">This is a synthetic pilot record verified in the development database only. It is not a real, provider-confirmed facility.</p></div>
        <div className="section-heading"><h2>Meet the care team</h2></div>
        {apiDoctorsStatus === "loading" && <p className="status status-loading" role="status">Loading doctors…</p>}
        {apiDoctorsStatus === "error" && <p className="status status-error" role="alert">{pilotError || "The care team could not be loaded."}</p>}
        {apiDoctorsStatus === "success" && apiDoctors.length === 0 && <div className="empty-state"><h3>No doctors listed</h3><p>This pilot hospital has no bookable doctors yet.</p></div>}
        <div className="doctor-list">{apiDoctors.map(doctor => <button key={doctor.id} className="doctor-row" onClick={() => openPilotDoctor(doctor)}><span className="doctor-avatar">{doctor.name.split(" ").at(-1)?.[0]}</span><span><b>{doctor.name}</b><small>{doctor.specialty ?? "General"}{doctor.qualifications ? ` · ${doctor.qualifications}` : ""}</small></span><Icon name="arrow" size={17} /></button>)}</div>
      </main>;
      break;
    case "doctor-profile":
      content = <main className="main-content narrow"><button className="back-link" onClick={() => go("hospital-details")}><Icon name="back" size={16} /> Back to hospital</button><div className="doctor-profile"><span className="doctor-avatar large-avatar">{selectedApiDoctor?.name.split(" ").at(-1)?.[0]}</span><span className="eyebrow">SYNTHETIC PILOT DOCTOR · VITALSGO API</span><h1>{selectedApiDoctor?.name ?? "Doctor"}</h1><p>{selectedApiDoctor?.specialty ?? "General"}{selectedApiDoctor?.qualifications ? ` · ${selectedApiDoctor.qualifications}` : ""}</p></div><div className="info-card"><h3>A thoughtful approach to care</h3><p className="body-copy">This is a synthetic pilot clinician record for development. Credentials, services and availability are not provider-confirmed.</p></div><h2>Choose a visit</h2><div className="visit-options"><button className="visit-option selected" aria-pressed="true">In-person consultation <small>At {selectedApiHospital?.name ?? "the pilot hospital"}</small></button><button className="visit-option" disabled>Video consultation <small>Not available in this pilot</small></button></div><Button onClick={() => void openSlots()}>Choose a time <Icon name="arrow" size={18} /></Button></main>;
      break;
    case "slots":
      content = <main className="main-content narrow">{pageHeader("Choose a time", "Live availability from the VitalsGo pilot API.")}
        <label className="field"><span>Appointment date</span><select value={slotDate} onChange={event => void changeSlotDate(event.target.value)}>{pilotDateOptions(10).map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
        {slotsStatus === "loading" && <p className="status status-loading" role="status">Loading availability…</p>}
        {slotsStatus === "error" && <p className="status status-error" role="alert">{bookingError || "Availability could not be loaded."}</p>}
        {slotsStatus === "success" && slots.length === 0 && <div className="empty-state"><span className="empty-icon"><Icon name="calendar" size={24} /></span><h3>No slots on {formatPilotDate(slotDate)}</h3><p>Try another date.</p></div>}
        {slots.length > 0 && <div className="slot-grid">{slots.map(slot => <button key={slot.id} className={`slot ${selectedSlotId === slot.id ? "selected" : ""}`} aria-pressed={selectedSlotId === slot.id} disabled={!slot.available} onClick={() => setSelectedSlotId(slot.id)}>{slot.startTime}–{slot.endTime}{!slot.available ? " (booked)" : ""}</button>)}</div>}
        <div className="notice-strip"><Icon name="shield" size={18} /> Availability is synthetic and not provider-confirmed. Your slot is revalidated when you submit.</div>
        <Button onClick={() => go("appointment-details")} disabled={!selectedSlotId}>Continue <Icon name="arrow" size={18} /></Button></main>;
      break;
    case "appointment-details": {
      const slotTime = slots.find(s => s.id === selectedSlotId);
      content = <main className="main-content narrow">{pageHeader("Appointment details", "Tell the care team what you would like help with.")}<div className="info-card soft-card"><Icon name="calendar" /><span><b>{selectedApiDoctor?.name ?? "Doctor"}</b><small>{selectedApiHospital?.name ?? "Pilot hospital"} · {formatPilotDate(slotDate)}{slotTime ? ` · ${slotTime.startTime}–${slotTime.endTime}` : ""}</small></span></div><form className="stack-form" onSubmit={event => { event.preventDefault(); const values = new FormData(event.currentTarget); setVisitReason(String(values.get("visitReason") ?? "").trim()); setVisitNotes(String(values.get("visitNotes") ?? "")); go("booking-review"); }}><label className="field"><span>Reason for visit</span><textarea name="visitReason" required onChange={event => event.currentTarget.setCustomValidity(event.currentTarget.value.trim() ? "" : "Enter at least one non-space character.")} maxLength={500} defaultValue={visitReason} placeholder="Briefly describe the reason for your visit" rows={4} /></label><label className="field"><span>Additional notes <small>(optional)</small></span><textarea name="visitNotes" maxLength={1000} defaultValue={visitNotes} placeholder="Anything else the provider should know?" rows={3} /></label><p className="fine-print">Avoid entering sensitive medical details. Your reason and notes are sent to the VitalsGo pilot API and stored with your synthetic request.</p><Button type="submit" disabled={!selectedSlotId}>Review details <Icon name="arrow" size={18} /></Button></form></main>;
      break;
    }
    case "booking-review": {
      const slotTime = slots.find(s => s.id === selectedSlotId);
      content = <main className="main-content narrow">{pageHeader("Review your visit", "Please check the details before submitting your request.")}<div className="summary-card"><div className="summary-icon"><Icon name="calendar" /></div><div><span className="eyebrow">PILOT REQUEST · NOT PROVIDER-CONFIRMED</span><h2>{selectedApiDoctor?.name ?? "Doctor"}</h2><p>{selectedApiDoctor?.specialty ?? "General"}</p><div className="summary-line">{formatPilotDate(slotDate)} <span>·</span> {slotTime ? `${slotTime.startTime}–${slotTime.endTime}` : "—"}</div><div className="summary-line">{selectedApiHospital?.name ?? "Pilot hospital"}</div><div className="summary-line">Reason: {visitReason}</div>{visitNotes.trim() && <div className="summary-line">Additional notes: {visitNotes}</div>}</div></div><form onSubmit={confirmPilotBooking} className="stack-form"><label className="checkbox-line"><input type="checkbox" required /> I understand this is a synthetic request and the provider has not confirmed any appointment.</label><StatusNote status={status} success="Submitting your request…" error={bookingError || "Your request could not be submitted."} /><Button type="submit" disabled={status === "loading" || !selectedSlotId}>{!signedIn ? "Sign in to confirm" : status === "loading" ? "Submitting…" : "Submit request"}</Button></form><p className="fine-print">The slot is revalidated on the server and held against duplicate submissions. This is not a provider-confirmed booking.</p></main>;
      break;
    }
    case "booking-confirmation":
      content = <main className="center-page success-page"><div className="success-icon"><Icon name="check" size={36} /></div><span className="eyebrow">REQUEST RECORDED · NOT PROVIDER-CONFIRMED</span><h1>Your request<br />has been recorded.</h1><p>{bookingReference?.message ?? "This is a synthetic request. The provider has not confirmed an appointment."}</p><div className="reference-card"><span>REQUEST REFERENCE</span><b>{bookingReference?.reference ?? "—"}</b><small>{bookingReference?.doctorName ?? selectedApiDoctor?.name} · {bookingReference ? `${bookingReference.date} · ${bookingReference.startTime}–${bookingReference.endTime}` : ""}</small></div><Button onClick={() => go("journey")}>View My Journey <Icon name="arrow" size={18} /></Button><Button variant="text" onClick={() => go("home")}>Back to home</Button></main>;
      break;
    case "reschedule":
      content = <main className="main-content narrow"><button className="back-link" onClick={() => go("journey")}><Icon name="back" size={16} /> Back to My Journey</button>{pageHeader("Reschedule your request", `Move ${rescheduleTarget?.reference ?? "your request"} with ${rescheduleTarget?.doctorName ?? "your doctor"} to a new time.`, false)}
        <label className="field"><span>New date</span><select value={slotDate} onChange={event => void changeSlotDate(event.target.value)}>{pilotDateOptions(10).map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
        {slotsStatus === "loading" && <p className="status status-loading" role="status">Loading availability…</p>}
        {slotsStatus === "error" && <p className="status status-error" role="alert">{bookingError || "Availability could not be loaded."}</p>}
        {slotsStatus === "success" && slots.length === 0 && <div className="empty-state"><span className="empty-icon"><Icon name="calendar" size={24} /></span><h3>No slots on {formatPilotDate(slotDate)}</h3><p>Try another date.</p></div>}
        {slots.length > 0 && <div className="slot-grid">{slots.map(slot => <button key={slot.id} className={`slot ${selectedSlotId === slot.id ? "selected" : ""}`} aria-pressed={selectedSlotId === slot.id} disabled={!slot.available} onClick={() => setSelectedSlotId(slot.id)}>{slot.startTime}–{slot.endTime}{!slot.available ? " (booked)" : ""}</button>)}</div>}
        <div className="notice-strip"><Icon name="shield" size={18} /> The new slot is revalidated on the server; your old slot is released only if the move succeeds.{rescheduleTarget?.status.toLowerCase() === "confirmed" && " The hospital will need to confirm the new time."}</div>
        <StatusNote status={status} success="" error={rescheduleError} />
        <Button onClick={() => void confirmReschedule()} disabled={!selectedSlotId || status === "loading"}>{status === "loading" ? "Rescheduling…" : "Confirm new time"}</Button>
      </main>;
      break;
    case "journey": {
      const isPast = (item: PilotAppointment) => ["cancelled", "completed", "rejected"].includes(item.status.toLowerCase());
      const upcoming = journeyAppointments.filter(item => !isPast(item));
      const past = journeyAppointments.filter(isPast);
      const shown = journeyView === "upcoming" ? upcoming : past;
      content = <main className="main-content">{pageHeader("My Journey", "Your appointment requests from the VitalsGo pilot API.")}
        <div className="journey-tabs"><button className={journeyView === "upcoming" ? "active" : ""} aria-pressed={journeyView === "upcoming"} onClick={() => { setJourneyView("upcoming"); }}>Upcoming <span>{upcoming.length}</span></button><button className={journeyView === "past" ? "active" : ""} aria-pressed={journeyView === "past"} onClick={() => { setJourneyView("past"); }}>Past <span>{past.length}</span></button><button onClick={() => void loadJourney()}>Refresh</button></div>
        {journeyStatus === "loading" && <p className="status status-loading" role="status">Loading your appointments…</p>}
        {journeyStatus === "error" && <p className="status status-error" role="alert">{journeyError}</p>}
        {journeyStatus === "success" && shown.length === 0 && <div className="empty-state"><span className="empty-icon"><Icon name="calendar" size={24} /></span><h3>No {journeyView} requests</h3><p>{journeyView === "upcoming" ? "Book a pilot appointment from Explore to see it here." : "Cancelled and completed requests will appear here."}</p></div>}
        {shown.map(item => <article className="journey-appointment" key={item.id}><div className="appointment-date"><b>{item.date.slice(8, 10)}</b><span>{new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "short" }).format(new Date(`${item.date}T12:00:00Z`)).toUpperCase()}</span></div><div className="appointment-main"><span className="eyebrow">REQUEST · {item.confirmationStatus.replace(/_/g, " ").toUpperCase()}</span><h2>{item.doctorName}</h2><p>{item.hospital.name} · {item.hospital.city}</p><div className="appointment-time"><Icon name="calendar" size={15} /> {formatPilotDate(item.date)} <span>·</span> {item.startTime}–{item.endTime}</div><div className="tag-row"><span>Ref {item.reference}</span><span>{item.status}</span></div>{["requested", "confirmed"].includes(item.status.toLowerCase()) && <div className="appointment-actions"><Button variant="secondary" onClick={() => void startReschedule(item)}>Reschedule</Button><Button variant="text" onClick={() => void cancelPilotAppointment(item.id, item.status.toLowerCase() === "confirmed")}>{item.status.toLowerCase() === "confirmed" ? "Cancel appointment" : "Cancel request"}</Button></div>}</div></article>)}
        {stayJourney.length > 0 && <><div className="section-heading"><h2>Your stay requests</h2></div>{stayJourney.map(s => <article className="journey-appointment" key={s.id}><div className="appointment-date"><b>{s.stay.checkIn.slice(8, 10)}</b><span>{new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "short" }).format(new Date(`${s.stay.checkIn}T12:00:00Z`)).toUpperCase()}</span></div><div className="appointment-main"><span className="eyebrow">STAY · {s.confirmationStatus.replace(/_/g, " ").toUpperCase()}</span><h2>{s.property.name}</h2><p>{s.roomType} · {s.property.city}</p><div className="appointment-time"><Icon name="calendar" size={15} /> {s.stay.checkIn} → {s.stay.checkOut} · {s.guests} guest{s.guests === 1 ? "" : "s"}</div><div className="tag-row"><span>Ref {s.reference}</span><span>{s.status.replace(/_/g, " ")}</span></div></div></article>)}</>}
        <div className="section-heading"><h2>Planning around your care</h2></div>
        <button className="wide-row" onClick={() => go("trip")}><span className="row-icon peach"><Icon name="pin" /></span><span><b>Trip overview</b><small>Your care, stay and records in one place</small></span><Icon name="arrow" size={17} /></button>
        <button className="wide-row" onClick={() => go("stay-search")}><span className="row-icon lilac"><Icon name="home" /></span><span><b>Find a place to stay</b><small>Explore synthetic stays nearby</small></span><Icon name="arrow" size={17} /></button>
      </main>;
      break;
    }
    case "appointment-detail":
      content = <main className="main-content narrow">{pageHeader("Appointment details", "A sample booking request for preview only.")}<div className="info-card"><span className="eyebrow">SIMULATED REQUEST</span><h2>{selectedDoctor.name}</h2><p>{selectedDoctor.specialty} at {selectedHospital.name}</p><hr /><p><Icon name="calendar" size={16} /> {demoDates?.appointmentLong ?? "Sample appointment date"} · {selectedSlot}</p><p>Reference: VG-DEMO-1842</p><div className="notice-strip">This is not an actual confirmed visit. Contact a provider directly for real care.</div></div><Button variant="secondary" onClick={() => go("journey")}>Back to My Journey</Button></main>;
      break;
    case "locker": {
      const activeCount = (docId: string) => lockerGrants.filter(g => g.documentId === docId && isGrantActive(g)).length;
      content = <main className="main-content">{pageHeader("Medical Locker", "Your health documents, together and in your control.")}
        <div className="locker-banner"><span className="locker-shield"><Icon name="lock" size={24} /></span><div><b>Private by design</b><p>Documents stay on your device in this demo. Only you choose whether to share a record.</p></div><button className="inline-link" onClick={() => go("privacy")}>Learn more</button></div>
        <div className="section-heading"><div><span className="eyebrow">YOUR DOCUMENTS</span><h2>Records <span className="count-badge">{lockerDocs.length}</span></h2></div><button className="upload-button" onClick={() => fileInputRef.current?.click()}><Icon name="plus" size={17} /> Add document</button></div>
        <input ref={fileInputRef} type="file" hidden onChange={handleLockerUpload} aria-hidden="true" />
        {lockerMsg && <p className="status status-success" role="status">{lockerMsg}</p>}
        <div className="document-list">{lockerDocs.map(doc => { const active = activeCount(doc.id); return <button className="document-row" key={doc.id} onClick={() => { setSelectedLockerDoc(doc); setLockerMsg(""); go("document-detail"); }}><span className="doc-icon teal"><Icon name="file" /></span><span className="document-info"><b>{doc.name}</b><small>{doc.category} · {doc.sizeLabel}{active > 0 ? ` · shared with ${active}` : ""}</small></span><Icon name="arrow" size={16} /></button>; })}</div>
        {lockerDocs.length === 0 && <div className="empty-state"><span className="empty-icon"><Icon name="file" size={24} /></span><h3>No documents yet</h3><p>Add a document to get started.</p></div>}
        <p className="fine-print">Demo locker: files are not uploaded or stored on a server — only lightweight details live in this browser. Avoid adding real sensitive documents.</p>
      </main>;
      break;
    }
    case "document-detail": {
      const doc = selectedLockerDoc;
      const grants = doc ? lockerGrants.filter(g => g.documentId === doc.id) : [];
      const active = grants.filter(g => isGrantActive(g));
      content = <main className="main-content narrow"><button className="back-link" onClick={() => go("locker")}><Icon name="back" size={16} /> Medical Locker</button>{pageHeader(doc?.name ?? "Document", `${doc?.category ?? ""} · ${doc?.sizeLabel ?? ""}`, false)}
        {lockerMsg && <p className="status status-success" role="status">{lockerMsg}</p>}
        <div className="document-preview"><span className="doc-icon large-doc"><Icon name="file" size={31} /></span><b>{doc?.name}</b><small>Added {doc ? formatDateTime(doc.addedAt) : ""}</small><span className="preview-page"><Icon name="file" size={55} /><span>Preview not available in the demo</span><small>The file is not stored on a server</small></span></div>
        <label className="field"><span>Category</span><select value={doc?.category ?? "Other"} onChange={e => doc && updateDocCategory(doc.id, e.target.value)}>{LOCKER_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select></label>
        <div className="section-heading"><h2>Access & sharing</h2></div>
        {active.length === 0 ? <div className="info-card"><span className="row-icon teal"><Icon name="lock" /></span><div><b>Only you have access</b><p>No active recipients for this record.</p></div></div>
          : active.map(g => <div className="info-card" key={g.id}><span className="row-icon teal"><Icon name="shield" /></span><div style={{ flex: 1 }}><b>{g.recipient}</b><p>{g.purpose || "Access granted"} · expires {formatDateTime(g.expiresAt)}</p></div><Button variant="danger" onClick={() => revokeGrant(g.id)}>Revoke</Button></div>)}
        <Button onClick={() => { setLockerMsg(""); go("share"); }}>Share with a provider <Icon name="arrow" size={18} /></Button>
        {grants.length > active.length && <Button variant="secondary" onClick={() => go("share-revoked")}>View sharing history</Button>}
        <button className="inline-link danger-link" onClick={() => doc && removeLockerDoc(doc.id)}>Remove from locker</button>
      </main>;
      break;
    }
    case "share":
      content = <main className="main-content narrow"><button className="back-link" onClick={() => go("document-detail")}><Icon name="back" size={16} /> Document</button>{pageHeader("Share a record", `Grant access to "${selectedLockerDoc?.name ?? "this record"}".`, false)}<div className="consent-callout"><Icon name="shield" /><div><b>Your permission matters</b><p>Grant access to a named recipient for a limited purpose and time. You can revoke any time.</p></div></div><form onSubmit={createGrant} className="stack-form"><label className="field"><span>Recipient or care provider <span className="required">*</span></span><input name="recipient" type="text" placeholder="e.g. Dr. Asha Rao, Harborview" required pattern={".*\\S.*"} title="Enter at least one non-space character." maxLength={120} /></label><label className="field"><span>Purpose of access</span><select name="purpose" required defaultValue=""><option value="" disabled>Select a purpose</option><option>Appointment preparation</option><option>Care coordination</option><option>Second opinion</option></select></label><label className="field"><span>Access ends</span><select name="duration" defaultValue="7 days"><option>24 hours</option><option>7 days</option><option>30 days</option></select></label><label className="checkbox-line"><input type="checkbox" required /> I consent to share this record with the recipient above.</label><Button type="submit">Grant access <Icon name="arrow" size={18} /></Button></form><p className="fine-print">Demo grant only — the document does not leave your browser. In production, revoking stops future VitalsGo access but cannot recall copies already downloaded.</p></main>;
      break;
    case "share-revoked": {
      const doc = selectedLockerDoc;
      const grants = doc ? lockerGrants.filter(g => g.documentId === doc.id) : [];
      content = <main className="main-content narrow"><button className="back-link" onClick={() => go("document-detail")}><Icon name="back" size={16} /> Document</button>{pageHeader("Sharing history", `Access grants for "${doc?.name ?? "this record"}".`, false)}
        {grants.length === 0 ? <div className="empty-state"><h3>No grants yet</h3><p>Share this record to create a grant.</p></div>
          : grants.map(g => { const label = grantStatusLabel(g); return <div className="info-card" key={g.id}><span className={`row-icon ${label === "Active" ? "teal" : "lilac"}`}><Icon name="shield" /></span><div style={{ flex: 1 }}><b>{g.recipient} · {label}</b><p>{g.purpose || "Access"} · granted {formatDateTime(g.createdAt)} · {label === "Revoked" ? `revoked ${formatDateTime(g.revokedAt!)}` : `expires ${formatDateTime(g.expiresAt)}`}</p></div>{label === "Active" && <Button variant="danger" onClick={() => revokeGrant(g.id)}>Revoke</Button>}</div>; })}
        <p className="fine-print">Revoking stops future VitalsGo access. It cannot guarantee deletion of copies a recipient already downloaded.</p>
      </main>;
      break;
    }
    case "trip": {
      const tripAppt = journeyAppointments.find(a => !["cancelled", "completed", "rejected"].includes(a.status.toLowerCase()));
      const tripStay = stayJourney.find(s => !["cancelled", "rejected"].includes(s.status.toLowerCase()));
      const steps = [Boolean(tripAppt), Boolean(tripStay), lockerDocs.length > 0].filter(Boolean).length;
      content = <main className="main-content">{pageHeader("Trip overview", "Your care plans, together.", false)}
        <div className="trip-card"><span className="eyebrow">YOUR CARE TRIP</span><h2>{tripAppt ? `${tripAppt.hospital.city} care visit` : "Plan your care trip"}</h2><p><Icon name="calendar" size={16} /> {tripAppt ? `${formatPilotDate(tripAppt.date)} · ${tripAppt.startTime}–${tripAppt.endTime}` : "No appointment booked yet"}</p><div className="trip-progress"><span className={steps >= 1 ? "done" : ""}>{steps >= 1 ? <Icon name="check" size={14} /> : "1"}</span><i /><span className={steps >= 2 ? "done" : "current"}>{steps >= 2 ? <Icon name="check" size={14} /> : "2"}</span><i /><span className={steps >= 3 ? "done" : ""}>{steps >= 3 ? <Icon name="check" size={14} /> : "3"}</span></div><div className="trip-steps"><span>Book care</span><span>Arrange a stay</span><span>Gather records</span></div></div>
        <div className="section-heading"><h2>Your trip checklist</h2></div>
        <button className="checklist-row" onClick={() => requireAuth("journey")}><span className={`checkmark ${tripAppt ? "" : "empty-check"}`}>{tripAppt && <Icon name="check" size={15} />}</span><span><b>Care appointment</b><small>{tripAppt ? `${tripAppt.doctorName} · ${tripAppt.hospital.name}` : "No appointment yet — find a hospital"}</small></span><Icon name="arrow" size={16} /></button>
        <button className="checklist-row" onClick={() => go("stay-search")}><span className={`checkmark ${tripStay ? "" : "empty-check"}`}>{tripStay && <Icon name="check" size={15} />}</span><span><b>Nearby stay</b><small>{tripStay ? `${tripStay.property.name} · ${tripStay.stay.checkIn} → ${tripStay.stay.checkOut}` : "No stay yet — find a place close to care"}</small></span><Icon name="arrow" size={16} /></button>
        <button className="checklist-row" onClick={() => requireAuth("locker")}><span className={`checkmark ${lockerDocs.length > 0 ? "" : "empty-check"}`}>{lockerDocs.length > 0 && <Icon name="check" size={15} />}</span><span><b>Gather your records</b><small>{lockerDocs.length > 0 ? `${lockerDocs.length} document${lockerDocs.length === 1 ? "" : "s"} in your Medical Locker` : "Add documents to your Medical Locker"}</small></span><Icon name="arrow" size={16} /></button>
        {!tripAppt && <Button onClick={() => go("explore")}>Find care <Icon name="arrow" size={18} /></Button>}
      </main>;
      break;
    }
    case "stay-search": {
      const matches = stays.filter(s => `${s.name} ${s.destination} ${s.category}`.toLowerCase().includes(staySearch.toLowerCase()));
      content = <main className="main-content">
        {pageHeader("A stay close to care", "Synthetic accommodation listings from the VitalsGo API.", true)}
        <div className="search-panel">{searchBox("Search by property or destination", staySearch, setStaySearch)}</div>
        <div className="notice-strip"><Icon name="shield" size={18} /> Synthetic sample inventory. Prices and availability are not provider-confirmed.</div>
        {stayStatus === "loading" && <p className="status status-loading" role="status">Loading stays…</p>}
        {stayStatus === "error" && <div><p className="status status-error" role="alert">{stayError}</p><Button variant="secondary" onClick={() => void loadStays()}>Try again</Button></div>}
        <div className="stay-list">
          {stayStatus === "success" && matches.map(stay => <article className="stay-card" key={stay.id}>
            <div className="stay-art lilac-stay"><span>STAY NEAR CARE</span><span className="stay-sun">☼</span></div>
            <div className="provider-content">
              <div className="card-title-row"><h3>{stay.name}</h3><DemoTag /></div>
              <p style={{ textTransform: "capitalize" }}>{stay.category} <span className="separator">·</span> {stay.destination}</p>
              <span className="tag-row"><span>{formatPrice(stay.indicativePricing)}</span><span>Up to {stay.maxGuestsPerRoom} guests</span></span>
              <Button variant="secondary" onClick={() => void openStay(stay)}>View stay <Icon name="arrow" size={17} /></Button>
            </div>
          </article>)}
          {stayStatus === "success" && matches.length === 0 && <div className="empty-state"><h3>No stays found</h3><p>Try another search.</p><Button variant="secondary" onClick={() => clearSearch(setStaySearch)}>Clear search</Button></div>}
        </div>
      </main>;
      break;
    }
    case "stay-detail":
      content = <main className="main-content narrow"><button className="back-link" onClick={() => go("stay-search")}><Icon name="back" size={16} /> Accommodation</button><div className="stay-art detail-stay lilac-stay"><span>STAY NEAR CARE</span><span className="stay-sun">☼</span></div><div className="detail-title-row"><div><span className="eyebrow">SYNTHETIC PILOT PROPERTY · VITALSGO API</span><h1>{selectedApiStay?.name ?? "Property"}</h1><p style={{ textTransform: "capitalize" }}>{selectedApiStay?.category} <span className="separator">·</span> {selectedApiStay?.destination}</p></div><DemoTag /></div><p className="body-copy">{selectedApiStay?.description}</p><div className="info-card"><h3>Indicative rate</h3><div className="tag-row"><span>{selectedApiStay ? formatPrice(selectedApiStay.indicativePricing) : ""}</span><span>Up to {selectedApiStay?.maxGuestsPerRoom} guests per room</span><span>{selectedApiStay?.demoInventory.rooms} sample rooms</span></div><p className="fine-print">This is a synthetic sample listing, not a verified property. Rates and availability are not provider-confirmed.</p></div><div className="notice-strip">No live room availability or payment. Your request stays pending until the property confirms.</div><Button onClick={() => go("stay-reservation")}>Request this stay <Icon name="arrow" size={18} /></Button></main>;
      break;
    case "stay-reservation": {
      const nights = Math.max(0, Math.round((new Date(`${stayCheckOut}T00:00:00Z`).getTime() - new Date(`${stayCheckIn}T00:00:00Z`).getTime()) / 86400000));
      content = <main className="main-content narrow">{pageHeader("Request your stay", "Send no payment — the property has not confirmed anything.", false)}<div className="summary-card"><div className="summary-icon lilac"><Icon name="home" /></div><div><span className="eyebrow">PILOT PROPERTY · NOT PROVIDER-CONFIRMED</span><h2>{selectedApiStay?.name}</h2><p>{selectedApiStay?.destination}</p><span className="summary-line">{selectedApiStay ? formatPrice(selectedApiStay.indicativePricing) : ""}</span></div></div><form className="stack-form" onSubmit={confirmStayBooking}><label className="field"><span>Check-in</span><select value={stayCheckIn} onChange={e => setStayCheckIn(e.target.value)}>{pilotDateOptions(14).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label><label className="field"><span>Check-out</span><select value={stayCheckOut} onChange={e => setStayCheckOut(e.target.value)}>{pilotDateOptions(14).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label><label className="field"><span>Guests</span><select value={stayGuests} onChange={e => setStayGuests(Number(e.target.value))}>{Array.from({ length: selectedApiStay?.maxGuestsPerRoom ?? 3 }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}</select></label>{nights > 0 ? <p className="fine-print">{nights} night{nights === 1 ? "" : "s"}.</p> : <p className="status status-error" role="alert">Check-out must be after check-in.</p>}<label className="checkbox-line"><input type="checkbox" required /> I understand this is a synthetic request and the property has not confirmed a booking.</label><StatusNote status={status} success="Submitting your request…" error={stayBookingError || "Your stay request could not be submitted."} /><Button type="submit" disabled={status === "loading" || nights <= 0}>{!signedIn ? "Sign in to confirm" : status === "loading" ? "Submitting…" : "Submit stay request"}</Button></form><p className="fine-print">No payment is taken. The request persists as a synthetic record that stays pending until a property staff member confirms it.</p></main>;
      break;
    }
    case "stay-confirmation":
      content = <main className="center-page success-page"><div className="success-icon"><Icon name="check" size={36} /></div><span className="eyebrow">REQUEST RECORDED · NOT PROVIDER-CONFIRMED</span><h1>Your stay request<br />has been recorded.</h1><p>{stayBookingRef?.message ?? "This is a synthetic request. The property has not confirmed a reservation."}</p><div className="reference-card"><span>REQUEST REFERENCE</span><b>{stayBookingRef?.reference ?? "—"}</b><small>{stayBookingRef?.property.name} · {stayBookingRef?.roomType} · {stayBookingRef ? `${stayBookingRef.stay.checkIn} → ${stayBookingRef.stay.checkOut}` : ""}</small></div><Button onClick={() => go("stay-search")}>Explore other stays <Icon name="arrow" size={18} /></Button><Button variant="text" onClick={() => go("home")}>Back to home</Button></main>;
      break;
    case "profile":
      content = <main className="main-content">{pageHeader("Your profile", "A few details to make your experience yours.")}<div className="profile-card"><span className="profile-avatar">{demoProfileName.trim().charAt(0).toUpperCase()}</span><div><h2>{demoProfileName}</h2><p>{demoProfileEmail} · Demo profile</p><button className="inline-link" onClick={() => go("settings")}>Edit profile</button></div></div><div className="settings-group"><span className="eyebrow">PREFERENCES</span><button className="wide-row" onClick={() => go("settings")}><span className="row-icon peach"><Icon name="menu" /></span><span><b>Settings</b><small>Personal details and app preferences</small></span><Icon name="arrow" size={17} /></button><button className="wide-row" onClick={() => go("security")}><span className="row-icon teal"><Icon name="lock" /></span><span><b>Security & privacy</b><small>Keep your account protected</small></span><Icon name="arrow" size={17} /></button><button className="wide-row" onClick={() => go("notifications")}><span className="row-icon lilac"><Icon name="bell" /></span><span><b>Notifications</b><small>Choose what you hear from us</small></span><Icon name="arrow" size={17} /></button><button className="wide-row" onClick={() => go("help")}><span className="row-icon peach"><span>?</span></span><span><b>Help & support</b><small>Answers and friendly support</small></span><Icon name="arrow" size={17} /></button><button className="wide-row" onClick={() => go("review")}><span className="row-icon teal"><span>♡</span></span><span><b>Share feedback</b><small>Help us do better</small></span><Icon name="arrow" size={17} /></button></div><div className="logout-row"><Button variant="text" onClick={() => go("logout")}>Sign out</Button><button className="inline-link danger-link" onClick={() => go("deletion")}>Request account deletion</button></div><p className="fine-print">VitalsGo is a demo. Account actions are not transmitted.</p></main>;
      break;
    case "settings":
      content = <main className="main-content narrow">{pageHeader("Settings", "Manage your profile and preferences.")}<form className="stack-form" onSubmit={e => submit(e)}><Field label="Full name" defaultValue={demoProfileName} required /><Field label="Email" type="email" defaultValue={demoProfileEmail} required /><Field label="Phone number" type="tel" placeholder="+91 00000 00000" /><label className="field"><span>Preferred language</span><select defaultValue="English"><option>English</option><option>हिन्दी</option><option>ಕನ್ನಡ</option><option>தமிழ்</option></select></label><StatusNote status={status} success="Demo form submitted. No profile or preference data was saved." /><Button type="submit" disabled={status === "loading"}>Save demo preferences</Button></form><button className="wide-row" onClick={() => go("preferences")}><span><b>App preferences</b><small>Language and accessibility</small></span><Icon name="arrow" /></button></main>;
      break;
    case "security":
      content = <main className="main-content narrow">{pageHeader("Security & privacy", "You stay in control of your information.")}<div className="info-card"><span className="row-icon teal"><Icon name="shield" /></span><div><h3>Your account security</h3><p>Security controls are preview-only until connected to the authenticated API.</p></div></div><button className="wide-row" onClick={() => setStatus("error")}><span><b>Change password</b><small>Password changes unavailable in demo</small></span><Icon name="arrow" /></button><button className="wide-row" onClick={() => setStatus("error")}><span><b>Two-step verification</b><small>Not configured in demo</small></span><Icon name="arrow" /></button><button className="wide-row" onClick={() => go("privacy")}><span><b>Privacy controls</b><small>Data and consent information</small></span><Icon name="arrow" /></button><StatusNote status={status} success="" error="This security action requires the connected account service." /></main>;
      break;
    case "notifications":
      content = <main className="main-content narrow">{pageHeader("Notifications", "Updates about your care journey.", false)}
        <div className="notice-strip"><Icon name="bell" size={18} /> Demo notifications — nothing is delivered by email, SMS or push.</div>
        <div className="notification-list">
          {notifications.length === 0 ? <div className="empty-state"><span className="empty-icon"><Icon name="bell" size={24} /></span><h3>You're all caught up</h3><p>New updates will appear here.</p></div>
            : notifications.map(n => <article className="notification-card" key={n.id}><span className={`row-icon ${n.tone}`}><Icon name={n.icon} /></span><div><span className="eyebrow">{n.category}</span><b>{n.title}</b><p>{n.body}</p><small>{n.time}</small></div></article>)}
        </div>
        <Button variant="secondary" onClick={() => go("notification-preferences")}>Manage notification preferences</Button>
      </main>;
      break;
    case "notification-preferences": {
      const prefRows: { key: keyof NotificationPrefs; title: string; detail: string }[] = [
        { key: "appointments", title: "Appointment updates", detail: "Changes to your care plans" },
        { key: "locker", title: "Medical Locker activity", detail: "When consent settings change" },
        { key: "trips", title: "Trip reminders", detail: "Gentle reminders about your plans" },
        { key: "product", title: "Product updates", detail: "News from the VitalsGo team" },
      ];
      content = <main className="main-content narrow">{pageHeader("Notification preferences", "Choose what you'd like to hear about.", false)}<div className="toggle-list">{prefRows.map(row => <label className="toggle-row" key={row.key}><span><b>{row.title}</b><small>{row.detail}</small></span><input type="checkbox" checked={notifPrefs[row.key]} aria-label={row.title} onChange={e => { const next = { ...notifPrefs, [row.key]: e.target.checked }; setNotifPrefs(next); savePrefs(next); setLockerMsg(""); }} /></label>)}</div><p className="fine-print">Saved in this browser for the demo. No messages are actually sent.</p></main>;
      break;
    }
    case "preferences":
      content = <main className="main-content narrow">{pageHeader("App preferences", "Make the experience work for you.")}<form className="stack-form" onSubmit={e => submit(e)}><label className="field"><span>Language</span><select defaultValue="English"><option>English</option><option>हिन्दी</option><option>ಕನ್ನಡ</option><option>தமிழ்</option></select></label><p className="fine-print">Language selection is not applied in this demo; the interface remains in English.</p><label className="checkbox-line"><input type="checkbox" checked={largeText} onChange={event => setLargeText(event.target.checked)} /> Larger text</label><label className="checkbox-line"><input type="checkbox" checked={reduceMotion} onChange={event => setReduceMotion(event.target.checked)} /> Reduce motion</label><label className="checkbox-line"><input type="checkbox" checked={highContrast} onChange={event => setHighContrast(event.target.checked)} /> Use higher contrast</label><StatusNote status={status} success="No account preferences were saved. Accessibility controls only affect this preview." /><Button type="submit">Save preferences</Button><p className="fine-print">Accessibility choices apply immediately in this preview and are not saved to an account.</p></form></main>;
      break;
    case "help":
      content = <main className="main-content narrow">{pageHeader("How can we help?", "A little guidance, whenever you need it.")}<div className="faq-list"><details><summary>Can I book a real appointment here?</summary><p>No. This is a synthetic preview. No appointment is sent to a provider.</p></details><details><summary>Are these hospital and stay listings real?</summary><p>All listings, locations, ratings and availability shown in this demo are synthetic and should not be used to make care or travel decisions.</p></details><details><summary>How does document sharing work?</summary><p>The interface demonstrates a consent flow only. No medical record leaves this demo, and the connected service must enforce patient permissions.</p></details><details><summary>How can I get help?</summary><p>Use the demo ticket form to preview what support might look like. It will not be sent.</p></details></div><Button onClick={() => go("ticket")}>Contact support <Icon name="arrow" size={17} /></Button><button className="wide-row" onClick={() => go("emergency")}><span><b>Emergency information</b><small>For urgent help, contact local emergency services.</small></span><Icon name="arrow" /></button></main>;
      break;
    case "ticket":
      content = <main className="main-content narrow">{pageHeader("Contact support", "Send a support request to the VitalsGo team.")}{!signedIn && <div className="notice-strip">Sign in is required to send a support request. <button className="inline-link" onClick={() => { setAuthMode("signin"); go("auth"); }}>Sign in</button></div>}<form className="stack-form" onSubmit={createSupportTicket}><label className="field"><span>Topic</span><select name="topic" defaultValue="Account help"><option>Account help</option><option>Appointments</option><option>Medical Locker</option><option>Accommodation</option><option>Other</option></select></label><label className="field"><span>Message</span><textarea name="message" required minLength={1} maxLength={5000} onChange={event => event.currentTarget.setCustomValidity(event.currentTarget.value.trim() ? "" : "Enter at least one non-space character.")} placeholder="Tell us what you need help with. Please avoid sharing sensitive medical details." rows={5} /></label><StatusNote status={status} success="Your support request has been sent." error={accountError || "Your support request could not be sent."} /><Button type="submit" disabled={status === "loading" || !signedIn}>{status === "loading" ? "Sending…" : "Send support request"}</Button></form></main>;
      break;
    case "ticket-detail":
      content = <main className="main-content narrow">{pageHeader("Support request received", "Your request is now recorded for the support team.")}<div className="info-card"><span className="eyebrow">SUPPORT REQUEST</span><h2>{supportTicketId}</h2><p>Status: Open</p><p>You can return to Help & support if you need to send another request.</p></div><Button variant="secondary" onClick={() => go("help")}>Back to Help & support</Button></main>;
      break;
    case "privacy":
      content = <main className="main-content narrow">{pageHeader("Your privacy", "Your health information deserves thoughtful care.")}<div className="privacy-content"><div className="privacy-icon"><Icon name="shield" size={27} /></div><h2>You’re in control</h2><p>VitalsGo’s connected service must protect health information with authentication, patient ownership checks and explicit consent. This preview does not collect or store real health data.</p><h3>Sharing and consent</h3><p>When connected, sharing should name a recipient, scope and duration. Revoking access stops future VitalsGo access, but cannot guarantee deletion of copies a recipient already lawfully downloaded.</p><h3>Demo data only</h3><p>Every provider, appointment, record and property shown here is synthetic. No bookings, notifications or support requests are sent.</p><Button variant="secondary" onClick={() => go("locker")}>Back to Medical Locker</Button></div></main>;
      break;
    case "emergency":
      content = <main className="main-content narrow">{pageHeader("Emergency information", "For urgent help, contact local emergency services directly.", false)}
        <div className="emergency-card"><span className="emergency-icon">!</span><h2>Need urgent medical care?</h2><p>VitalsGo is not an emergency service. If you may be in immediate danger, call your local emergency number or go to the nearest emergency department.</p></div>
        <div className="section-heading"><h2>India emergency numbers</h2></div>
        <a className="wide-row" href="tel:112"><span className="row-icon peach"><Icon name="bell" /></span><span><b>112 — All-in-one emergency</b><small>Police, fire and medical (national)</small></span><Icon name="arrow" /></a>
        <a className="wide-row" href="tel:108"><span className="row-icon teal"><Icon name="cross" /></span><span><b>108 — Ambulance</b><small>Emergency medical response</small></span><Icon name="arrow" /></a>
        <a className="wide-row" href="tel:102"><span className="row-icon lilac"><Icon name="heart" /></span><span><b>102 — Medical / maternity</b><small>Public ambulance service</small></span><Icon name="arrow" /></a>
        <p className="fine-print">Numbers shown are for India. If you are elsewhere, verify the correct emergency number with local authorities. Keep key medication and allergy details accessible to your care team.</p>
      </main>;
      break;
    case "review":
      content = <main className="main-content narrow">{pageHeader("Share your feedback", "Your thoughts help us make care feel more human.")}<form className="stack-form" onSubmit={e => submit(e)}><label className="field"><span>What would you like to share?</span><select defaultValue="Your VitalsGo experience"><option>Your VitalsGo experience</option><option>Care discovery</option><option>Medical Locker</option><option>Travel planning</option></select></label><fieldset className="rating-field"><legend>Your rating</legend>{[1, 2, 3, 4, 5].map(n => <label key={n}><input type="radio" name="rating" value={n} required /><span aria-label={`${n} stars`}>★</span></label>)}</fieldset><label className="field"><span>Your feedback</span><textarea rows={5} placeholder="Tell us what you think…" required onChange={event => event.currentTarget.setCustomValidity(event.currentTarget.value.trim() ? "" : "Enter at least one non-space character.")} /></label><StatusNote status={status} success="Thanks. Your sample feedback was not sent." /><Button type="submit">Submit demo feedback</Button><p className="fine-print">No review is published or transmitted.</p></form></main>;
      break;
    case "logout":
      content = <main className="center-page"><div className="onboarding-illustration"><div className="round-icon"><Icon name="home" size={28} /></div></div><span className="eyebrow">SIGN OUT</span><h1>Ready to sign out?</h1><p>This ends your VitalsGo session on this device.</p><div className="center-actions"><Button onClick={signOut} disabled={status === "loading"}>{status === "loading" ? "Signing out…" : "Sign out"}</Button><Button variant="secondary" onClick={back}>Stay signed in</Button></div><StatusNote status={status} success="" error={accountError} /></main>;
      break;
    case "deletion":
      content = <main className="main-content narrow">{pageHeader("Request account deletion", "You can ask to remove your account and associated data.")}<div className="consent-callout"><Icon name="shield" /><div><b>What happens to a request?</b><p>A connected service would verify the request and review applicable retention and safety requirements before taking action.</p></div></div><form className="stack-form" onSubmit={e => submit(e)}><Field label="Confirm your email" type="email" placeholder="asha@example.com" required /><label className="checkbox-line"><input type="checkbox" required /> I understand this submits a deletion request for review.</label><StatusNote status={status} success="Deletion request previewed only. Nothing was submitted." /><Button variant="danger" type="submit">Preview deletion request</Button></form><p className="fine-print">This demo does not have an account or send a deletion request.</p></main>;
      break;
    default:
      content = <main className="main-content"><h1>Welcome</h1><Button onClick={() => go("home")}>Go home</Button></main>;
  }

  if (screen === "welcome") {
    content = <main className="welcome-shell"><div className="welcome-copy"><span className="eyebrow">VITALSGO</span><h1>Care starts<br />with a clear next step.</h1><p>Create an account to find nearby healthcare providers in India and contact VitalsGo support.</p><Button onClick={() => go("onboarding")}>Get started <Icon name="arrow" size={18} /></Button><p className="signin-prompt">Already have an account? <button className="inline-link" onClick={() => { setAuthMode("signin"); go("auth"); }}>Sign in</button></p></div></main>;
  }
  if (screen === "home") {
    const firstName = signedIn ? (demoProfileName.trim().split(/\s+/)[0] || "there") : null;
    content = <main className="main-content">
      <section className="hero-home"><div>
        <span className="eyebrow">{signedIn ? "YOUR CARE JOURNEY" : "CARE, WHEREVER LIFE TAKES YOU"}</span>
        <h1>{signedIn ? <>Welcome back,<br className="mobile-break" /> {firstName}.</> : <>Find care,<br className="mobile-break" /> wherever you travel.</>}</h1>
        <p>{signedIn ? "Pick up where you left off, or find care near you." : "Browse hospitals near you, explore doctors and stays — no account needed. Sign in only when you're ready to book."}</p>
        <Button onClick={() => go("explore")}>Find care near you <Icon name="arrow" size={18} /></Button>
      </div><div className="hero-art" aria-hidden="true"><div className="hero-sun" /><div className="hero-heart"><Icon name="cross" size={38} /></div><span className="art-spark">✦</span></div></section>
      <div className="notice-strip"><span className="notice-icon"><Icon name="shield" size={18} /></span><span>{DEMO_NOTICE}</span></div>
      <button className="wide-row" onClick={() => go("emergency")}><span className="row-icon peach"><Icon name="bell" /></span><span><b>Emergency numbers</b><small>Call 112 or find other India emergency numbers</small></span><Icon name="arrow" size={17} /></button>
      <div className="section-heading"><div><span className="eyebrow">WHAT YOU CAN DO</span><h2>Everything for your care trip</h2></div></div>
      <div className="action-grid">
        <button className="action-card teal-card" onClick={() => go("explore")}><span className="action-icon"><Icon name="search" /></span><span><b>Find hospitals &amp; doctors</b><small>Real hospitals near you + bookable pilot clinics</small></span><Icon name="arrow" size={17} /></button>
        <button className="action-card lilac-card" onClick={() => go("stay-search")}><span className="action-icon"><Icon name="home" /></span><span><b>Find a place to stay</b><small>Accommodation close to your care</small></span><Icon name="arrow" size={17} /></button>
        <button className="action-card peach-card" onClick={() => requireAuth("locker")}><span className="action-icon"><Icon name="file" /></span><span><b>Your Medical Locker</b><small>Keep records together &amp; share with control</small></span><Icon name="arrow" size={17} /></button>
        <button className="action-card teal-card" onClick={() => requireAuth("journey")}><span className="action-icon"><Icon name="calendar" /></span><span><b>My Journey</b><small>Track your appointments &amp; stays</small></span><Icon name="arrow" size={17} /></button>
      </div>
      {!signedIn && <section className="upcoming-card"><div className="section-heading compact"><div><span className="eyebrow">NO ACCOUNT NEEDED TO LOOK AROUND</span><h2>Sign in only to book</h2></div></div><p>Explore hospitals, doctors and stays freely. You'll be asked to sign in at the moment you request a booking, so your requests are saved to your account.</p><Button variant="secondary" onClick={() => { setAuthMode("signin"); go("auth"); }}>Sign in or create an account <Icon name="arrow" size={16} /></Button></section>}
    </main>;
  }
  if (screen === "profile") {
    content = <main className="main-content narrow">{pageHeader("Your profile", "Account details saved to VitalsGo.")}<div className="profile-card"><span className="profile-avatar">{(profileData?.profile?.fullName ?? "T").charAt(0).toUpperCase()}</span><div><h2>{profileData?.profile?.fullName ?? demoProfileName}</h2><p>{profileData?.email ?? demoProfileEmail}</p>{profileData?.phone && <p>{profileData.phone}</p>}<p>Language: {profileData?.profile?.language ?? "en"}</p><p>Account status: {profileData?.status ?? "Active"}</p></div></div><div className="settings-group"><button className="wide-row" onClick={() => go("settings")}><span><b>Edit profile</b><small>Update account and emergency contact details</small></span><Icon name="arrow" /></button><button className="wide-row" onClick={() => go("ticket")}><span><b>Contact support</b><small>Send a request to the VitalsGo support team</small></span><Icon name="arrow" /></button><button className="wide-row" onClick={() => go("help")}><span><b>Help</b><small>Answers about booking and listings</small></span><Icon name="arrow" /></button><button className="wide-row" onClick={() => go("emergency")}><span><b>Emergency numbers</b><small>Call 112 or find other India emergency numbers</small></span><Icon name="arrow" /></button></div><Button variant="text" onClick={() => go("logout")}>Sign out</Button></main>;
  }
  if (screen === "settings") {
    const languageLabels: Record<string, string> = { en: "English", hi: "हिन्दी", kn: "ಕನ್ನಡ", ta: "தமிழ்" };
    content = <main className="main-content narrow">{pageHeader("Edit your profile", "Profile changes are saved to your VitalsGo account.")}<form className="stack-form" onSubmit={saveSettings}><Field label="Full name" name="fullName" defaultValue={profileData?.profile?.fullName ?? demoProfileName} required /><Field label="Email address" name="email" type="email" defaultValue={profileData?.email ?? demoProfileEmail} disabled /><Field label="Emergency contact name" name="emergencyContactName" defaultValue={profileData?.profile?.emergencyContactName ?? ""} /><Field label="Emergency contact phone" name="emergencyContactPhone" type="tel" defaultValue={profileData?.profile?.emergencyContactPhone ?? ""} /><label className="field"><span>Preferred language</span><select name="language" defaultValue={languageLabels[profileData?.profile?.language ?? "en"] ?? "English"}><option>English</option><option>हिन्दी</option><option>ಕನ್ನಡ</option><option>தமிழ்</option></select></label><label className="checkbox-line"><input type="checkbox" checked={largeText} onChange={event => setLargeText(event.target.checked)} /> Larger text</label><label className="checkbox-line"><input type="checkbox" checked={reduceMotion} onChange={event => setReduceMotion(event.target.checked)} /> Reduce motion</label><label className="checkbox-line"><input type="checkbox" checked={highContrast} onChange={event => setHighContrast(event.target.checked)} /> Use higher contrast</label><StatusNote status={status} success="Your profile has been saved." error={accountError || "Your profile could not be saved."} /><Button type="submit" disabled={status === "loading"}>{status === "loading" ? "Saving…" : "Save profile"}</Button></form></main>;
  }
  if (screen === "help") {
    content = <main className="main-content narrow">{pageHeader("How can we help?", "Get help with your VitalsGo account.")}<div className="faq-list"><details><summary>Are provider listings independently verified?</summary><p>No. Nearby hospital listings come from Google Places and have not been independently verified by VitalsGo. Only the VitalsGo pilot hospitals are bookable in-app.</p></details><details><summary>Can I book care through this app?</summary><p>You can request appointments and stays with the VitalsGo pilot listings. These are sample records, so no real visit or room is booked. For real care, contact the provider directly.</p></details><details><summary>How do I contact support?</summary><p>Sign in and submit a support request. Your request will appear in the admin support queue.</p></details></div><Button onClick={() => requireAuth("ticket")}>Contact support <Icon name="arrow" size={17} /></Button><button className="wide-row" onClick={() => go("emergency")}><span><b>Emergency numbers</b><small>Call 112 or find other India emergency numbers</small></span><Icon name="arrow" /></button></main>;
  }
  if (screen === "privacy") {
    content = <main className="main-content narrow">{pageHeader("Your privacy", "Account and support information is protected by authenticated API access.")}<div className="privacy-content"><p>Nearby hospital search uses your location only after you choose to search. VitalsGo sends the coordinates to the VitalsGo API, which queries Google Places server-side to find hospitals within 7.5 km. Your location is never sent to third parties from your browser.</p><p>Nearby listings are third-party data and are not independently verified. Do not rely on this app for emergency care.</p></div></main>;
  }
  const liveScreens = new Set(["welcome", "onboarding", "auth", "profile-setup", "home", "explore", "hospital-results", "hospital-details", "doctor-profile", "slots", "appointment-details", "booking-review", "booking-confirmation", "reschedule", "journey", "stay-search", "stay-detail", "stay-reservation", "stay-confirmation", "locker", "document-detail", "share", "share-revoked", "trip", "notifications", "notification-preferences", "profile", "settings", "help", "ticket", "ticket-detail", "privacy", "emergency", "logout"]);
  if (!liveScreens.has(screen)) {
    content = <main className="main-content narrow">{pageHeader("Not available yet", "This workflow is not connected to a live VitalsGo service. No sample records are shown.")}<Button variant="secondary" onClick={() => go("home")}>Return home</Button></main>;
  }

  const isCore = ["home", "explore", "hospital-results", "journey", "locker", "profile"].includes(screen);
  const isWelcome = ["welcome", "onboarding", "auth"].includes(screen);
  const accessibilityClasses = [
    isWelcome ? "welcome-app" : "",
    largeText ? "accessibility-large-text" : "",
    reduceMotion ? "accessibility-reduced-motion" : "",
    highContrast ? "accessibility-high-contrast" : "",
  ].filter(Boolean).join(" ");
  return <div className={`app-shell ${accessibilityClasses}`}>{topbar}<div className="app-frame">{!isWelcome && !isCore && <button className="screen-back" onClick={back}><Icon name="back" size={16} /> Back</button>}{content}</div>{!isWelcome && navigation}<footer className="global-disclaimer">Third-party provider listings are not independently verified. VitalsGo is not an emergency service.</footer></div>;
}
