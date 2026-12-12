/**
 * Local-only demo adapter. It deliberately does not make network requests.
 * Route references below are limited to the agreed API contract.
 */
export const contractRoutes = {
  profile: "/api/me",
  hospitals: "/api/hospitals",
  appointments: "/api/appointments",
  myAppointments: "/api/appointments/me",
  documents: "/api/medical-documents",
  consents: "/api/consents",
  accommodations: "/api/accommodations",
  accommodationBookings: "/api/accommodation-bookings",
  notifications: "/api/notifications",
  notificationPreferences: "/api/notifications/preferences",
  help: "/api/help",
  supportTickets: "/api/support-tickets",
  reviews: "/api/reviews",
  accountDeletion: "/api/me/deletion-request",
} as const;

export const DEMO_NOTICE =
  "Demo experience · Synthetic listings and availability · No real booking, payment, or notification is made.";

export const hospitals = [
  {
    id: "hospital-1",
    name: "Harborview Medical Centre",
    specialty: "Multispecialty",
    location: "Indiranagar · 2.4 km",
    rating: "4.8",
    reviews: "280+",
    image: "hospital",
    description:
      "A welcoming multispecialty centre with coordinated outpatient care and accessible facilities.",
    services: ["Cardiology", "Orthopaedics", "Women's health", "Diagnostics"],
  },
  {
    id: "hospital-2",
    name: "Lotus Grove Hospital",
    specialty: "Heart & wellness",
    location: "Koramangala · 4.1 km",
    rating: "4.7",
    reviews: "190+",
    image: "lotus",
    description:
      "A modern care team offering consultations, diagnostics and follow-up support.",
    services: ["Cardiology", "General medicine", "Imaging"],
  },
  {
    id: "hospital-3",
    name: "Sattva Care Clinic",
    specialty: "Family medicine",
    location: "HSR Layout · 5.8 km",
    rating: "4.6",
    reviews: "140+",
    image: "care",
    description:
      "A neighbourhood clinic focused on thoughtful primary and preventive care.",
    services: ["Family medicine", "Paediatrics", "Wellness"],
  },
];

export const doctors = [
  { id: "doctor-1", name: "Dr. Ananya Rao", specialty: "Cardiologist", experience: "12 years experience", rating: "4.9" },
  { id: "doctor-2", name: "Dr. Rohan Mehta", specialty: "Internal Medicine", experience: "9 years experience", rating: "4.8" },
  { id: "doctor-3", name: "Dr. Leena Joseph", specialty: "Orthopaedic surgeon", experience: "15 years experience", rating: "4.9" },
];

export const documents = [
  { id: "document-1", name: "Blood test results", detail: "Lab report · 12 Jun 2025", icon: "lab", size: "PDF · 1.2 MB" },
  { id: "document-2", name: "Prescription", detail: "Dr. Ananya Rao · 04 Jun 2025", icon: "rx", size: "PDF · 840 KB" },
  { id: "document-3", name: "Travel insurance", detail: "Policy document · 28 May 2025", icon: "shield", size: "PDF · 2.1 MB" },
];

export const properties = [
  { id: "stay-1", name: "The Fern House", location: "Indiranagar · 1.2 km from hospital", rating: "4.9", type: "Serviced apartment", color: "fern" },
  { id: "stay-2", name: "Olive & Oak Suites", location: "Domlur · 2.1 km from hospital", rating: "4.8", type: "Guest suite", color: "olive" },
  { id: "stay-3", name: "The Stillwater Inn", location: "Koramangala · 3.4 km from hospital", rating: "4.7", type: "Boutique stay", color: "water" },
];
