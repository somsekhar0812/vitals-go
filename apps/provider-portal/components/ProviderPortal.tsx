"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ApiClientError, createApiClient } from "@vitalsgo/api-client";

type Page = "Overview" | "Appointments" | "Doctors" | "Hospital profile";
type Hospital = {
  id: string;
  name: string;
  address: string;
  city: string;
  phone: string | null;
  email: string | null;
  verificationStatus: string;
};
type Dashboard = {
  hospital: { id: string; name: string; city: string };
  doctors: number;
  appointmentCounts: Record<string, number>;
};
type Appointment = {
  id: string;
  reference: string;
  status: string;
  patientName: string;
  doctorName: string;
  startsAt: string | null;
  endsAt: string | null;
};
type Doctor = {
  id: string;
  name: string;
  qualifications: string | null;
  status: string;
  specialty: { name: string } | null;
};

const pages: Page[] = ["Overview", "Appointments", "Doctors", "Hospital profile"];
const panelStyle = {
  background: "#fff",
  border: "1px solid #e6e9ed",
  borderRadius: 16,
  padding: 20,
  marginBottom: 16,
} as const;
const fieldStyle = {
  display: "grid",
  gap: 6,
  marginBottom: 14,
  maxWidth: 480,
} as const;

export default function ProviderPortal() {
  const api = useMemo(() => createApiClient({
    getAccessToken: () => localStorage.getItem("vitalsgo.accessToken") ?? undefined,
  }), []);
  const [signedIn, setSignedIn] = useState(false);
  const [page, setPage] = useState<Page>("Overview");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [hospital, setHospital] = useState<Hospital | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadWorkspace() {
    setLoading(true);
    setError("");
    try {
      const [summary, hospitalData, appointmentData, doctorData] = await Promise.all([
        api.provider.dashboard<Dashboard>(),
        api.provider.hospital<Hospital>(),
        api.provider.appointments<{ items: Appointment[] }>(),
        api.provider.doctors<{ items: Doctor[] }>(),
      ]);
      setDashboard(summary);
      setHospital(hospitalData);
      setAppointments(appointmentData.items);
      setDoctors(doctorData.items);
    } catch (reason) {
      setError(reason instanceof ApiClientError
        ? reason.message
        : "The provider workspace could not be loaded. Check the API connection.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (localStorage.getItem("vitalsgo.accessToken")) {
      setSignedIn(true);
      void loadWorkspace();
    }
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const session = await api.auth.login<{ accessToken: string }>({ email, password });
      localStorage.setItem("vitalsgo.accessToken", session.accessToken);
      setSignedIn(true);
      await loadWorkspace();
    } catch (reason) {
      setError(reason instanceof ApiClientError
        ? reason.message
        : "Sign-in failed. Check the API connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    try {
      await api.auth.logout();
    } catch (reason) {
      if (!(reason instanceof ApiClientError && reason.statusCode === 401)) {
        setError("Sign-out could not be confirmed. Please try again.");
        return;
      }
    }
    localStorage.removeItem("vitalsgo.accessToken");
    setSignedIn(false);
    setDashboard(null);
    setHospital(null);
    setAppointments([]);
    setDoctors([]);
    setError("");
  }

  async function updateAppointment(appointmentId: string, status: string) {
    setError("");
    setMessage("");
    try {
      await api.provider.updateAppointmentStatus(appointmentId, { status });
      setMessage("Appointment status saved.");
      await loadWorkspace();
    } catch (reason) {
      setError(reason instanceof ApiClientError
        ? reason.message
        : "The appointment status could not be saved.");
    }
  }

  async function saveHospital(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hospital) return;
    const form = new FormData(event.currentTarget);
    setError("");
    setMessage("");
    try {
      const saved = await api.provider.updateHospital<Hospital>({
        name: String(form.get("name") ?? "").trim(),
        address: String(form.get("address") ?? "").trim(),
        city: String(form.get("city") ?? "").trim(),
        phone: String(form.get("phone") ?? "").trim() || null,
        email: String(form.get("email") ?? "").trim() || null,
      });
      setHospital(saved);
      setMessage("Hospital profile saved.");
    } catch (reason) {
      setError(reason instanceof ApiClientError ? reason.message : "The profile could not be saved.");
    }
  }

  const field = (label: string, name: string, value: string, type = "text") => (
    <label key={name} style={fieldStyle}>
      <span>{label}</span>
      <input name={name} type={type} defaultValue={value} required={name !== "phone" && name !== "email"} />
    </label>
  );

  if (!signedIn) {
    return (
      <main style={{ maxWidth: 480, margin: "8vh auto", padding: 24 }}>
        <section style={panelStyle}>
          <p>VITALSGO · PROVIDER PORTAL</p>
          <h1>Hospital team sign in</h1>
          <p>Use an account provisioned for a hospital organization.</p>
          {error && <p role="alert">{error}</p>}
          <form onSubmit={signIn}>
            <label style={fieldStyle}>Work email<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <label style={fieldStyle}>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
            <button type="submit" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: 24, color: "#20323b" }}>
      <header style={{ ...panelStyle, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
        <div><p>VITALSGO · PROVIDER PORTAL</p><h1>{dashboard?.hospital.name ?? "Hospital workspace"}</h1><p>{dashboard?.hospital.city ?? ""}</p></div>
        <button type="button" onClick={() => void signOut()}>Sign out</button>
      </header>
      <nav aria-label="Provider portal" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        {pages.map((item) => <button key={item} type="button" aria-current={page === item ? "page" : undefined} onClick={() => setPage(item)}>{item}</button>)}
        <button type="button" onClick={() => void loadWorkspace()} disabled={loading}>Refresh</button>
      </nav>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      {loading && <p role="status">Loading hospital data…</p>}
      {!loading && !dashboard && !error && <p style={panelStyle}>No hospital workspace is associated with this account.</p>}
      {dashboard && page === "Overview" && <section style={panelStyle}>
        <h2>Overview</h2>
        <p>Doctors: {dashboard.doctors}</p>
        <h3>Appointments</h3>
        {Object.keys(dashboard.appointmentCounts).length === 0
          ? <p>No appointments have been requested.</p>
          : <ul>{Object.entries(dashboard.appointmentCounts).map(([status, count]) => <li key={status}>{status}: {count}</li>)}</ul>}
      </section>}
      {dashboard && page === "Appointments" && <section style={panelStyle}>
        <h2>Appointments</h2>
        {appointments.length === 0 ? <p>No appointments have been requested.</p> : appointments.map((item) => <article key={item.id} style={{ borderTop: "1px solid #e6e9ed", padding: "14px 0" }}>
          <strong>{item.reference}</strong> · {item.patientName}<p>{item.doctorName} · {item.startsAt ? new Date(item.startsAt).toLocaleString() : "Time not scheduled"} · {item.status}</p>
          <label>Update status <select defaultValue="" onChange={(event) => event.target.value && void updateAppointment(item.id, event.target.value)}>
            <option value="" disabled>Choose an action</option><option value="CONFIRMED">Confirm</option><option value="REJECTED">Reject</option><option value="CANCELLED">Cancel</option><option value="COMPLETED">Complete</option>
          </select></label>
        </article>)}
      </section>}
      {dashboard && page === "Doctors" && <section style={panelStyle}>
        <h2>Doctors</h2>
        {doctors.length === 0 ? <p>No doctors are listed for this hospital.</p> : <ul>{doctors.map((doctor) => <li key={doctor.id}>{doctor.name} · {doctor.specialty?.name ?? "Specialty not listed"} · {doctor.qualifications ?? "Qualifications not listed"} · {doctor.status}</li>)}</ul>}
      </section>}
      {dashboard && page === "Hospital profile" && hospital && <section style={panelStyle}>
        <h2>Hospital profile</h2><p>Verification: {hospital.verificationStatus}</p>
        <form onSubmit={saveHospital}>
          {field("Hospital name", "name", hospital.name)}
          {field("Address", "address", hospital.address)}
          {field("City", "city", hospital.city)}
          {field("Phone", "phone", hospital.phone ?? "")}
          {field("Email", "email", hospital.email ?? "", "email")}
          <button type="submit">Save profile</button>
        </form>
      </section>}
      <footer><small>Data is loaded from the VitalsGo API. Medical records are not exposed in this workspace.</small></footer>
    </main>
  );
}
