"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ApiClientError, createApiClient, websiteSession } from "@vitalsgo/api-client";
import { CodeField, needsCode, TwoStepSettings } from "@vitalsgo/web-ui";
import { DoctorsPage } from "./DoctorsPage";

type Page = "Overview" | "Appointments" | "Shared records" | "Doctors" | "Hospital profile" | "Security";
type Hospital = {
  id: string;
  name: string;
  address: string;
  city: string;
  phone: string | null;
  email: string | null;
  verificationStatus: string;
  isSample?: boolean;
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
type SharedRecords = {
  consentId: string;
  patientName: string;
  purpose: string;
  expiresAt: string | null;
  documents: { id: string; title: string; category: string; uploadedAt: string }[];
};

const pages: { name: Page; glyph: string }[] = [
  { name: "Overview", glyph: "▦" },
  { name: "Appointments", glyph: "▤" },
  { name: "Shared records", glyph: "▣" },
  { name: "Doctors", glyph: "✚" },
  { name: "Hospital profile", glyph: "⚙" },
  { name: "Security", glyph: "◉" },
];

const metricTones = ["aqua", "peach", "lilac", "green"] as const;

function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "H";
}

function formatTime(iso: string | null): string {
  if (!iso) return "Time not scheduled";
  const d = new Date(iso);
  return Number.isNaN(d.valueOf()) ? "Time not scheduled" : d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default function ProviderPortal() {
  const api = useMemo(() => createApiClient({ website: "hospital" }), []);
  const [signedIn, setSignedIn] = useState(false);
  const [page, setPage] = useState<Page>("Overview");
  const [mobileNav, setMobileNav] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [askCode, setAskCode] = useState(false);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [hospital, setHospital] = useState<Hospital | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [records, setRecords] = useState<SharedRecords[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadWorkspace() {
    setLoading(true);
    setError("");
    try {
      const [summary, hospitalData, appointmentData] = await Promise.all([
        api.provider.dashboard<Dashboard>(),
        api.provider.hospital<Hospital>(),
        api.provider.appointments<{ items: Appointment[] }>(),
      ]);
      setDashboard(summary);
      setHospital(hospitalData);
      setAppointments(appointmentData.items);
    } catch (reason) {
      // A sign-in that ended, or a login that was removed, goes back to the sign-in page.
      if (reason instanceof ApiClientError && reason.statusCode === 401) {
        websiteSession.forget();
        setSignedIn(false);
      }
      setError(reason instanceof ApiClientError
        ? reason.message
        : "The provider workspace could not be loaded. Check the API connection.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!websiteSession.exists()) return;
    setSignedIn(true);
    void websiteSession.upgrade(api).then(loadWorkspace);
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code") ?? "").trim();
    setLoading(true);
    setError("");
    try {
      await api.auth.login({ email, password, ...(code ? { code } : {}) });
      websiteSession.remember();
      setPassword("");
      setAskCode(false);
      setSignedIn(true);
      await loadWorkspace();
    } catch (reason) {
      if (needsCode(reason)) setAskCode(true);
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
    websiteSession.forget();
    setSignedIn(false);
    setDashboard(null);
    setHospital(null);
    setAppointments([]);
    setRecords(null);
    setPage("Overview");
    setError("");
  }

  async function updateAppointment(id: string, status: string) {
    setError("");
    setMessage("");
    try {
      await api.provider.updateAppointmentStatus(id, { status });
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

  // Loaded only when opened, because each look is recorded for the patient.
  async function loadRecords() {
    setRecords(null);
    setError("");
    try {
      setRecords((await api.provider.records<{ items: SharedRecords[] }>()).items);
    } catch (reason) {
      setError(reason instanceof ApiClientError ? reason.message : "Shared records could not be loaded.");
    }
  }

  async function downloadRecord(documentId: string) {
    setError("");
    setMessage("");
    try {
      const { url } = await api.provider.recordDownloadUrl<{ url: string }>(documentId);
      window.location.assign(url);
    } catch (reason) {
      setError(reason instanceof ApiClientError
        ? reason.statusCode === 404 ? "This document is no longer shared with your hospital." : reason.message
        : "The document could not be downloaded.");
    }
  }

  function selectPage(next: Page) {
    setPage(next);
    setMobileNav(false);
    if (next === "Shared records") void loadRecords();
  }

  if (!signedIn) {
    return (
      <main className="signin-page">
        <section className="signin-panel">
          <div className="brand signin-brand"><span className="vg-wordmark">Vitals<span>Go</span><i>.</i></span></div>
          <span className="demo-label"><span />Hospital portal</span>
          <p className="eyebrow">Hospital team</p>
          <h1>Sign in to your workspace</h1>
          <p className="muted">Use an account provisioned for a hospital organization.</p>
          {error && <div className="preview-warning" role="alert"><strong>Sign-in failed</strong><span>{error}</span></div>}
          <form className="signin-form" onSubmit={signIn}>
            <label className="field">Work email<input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
            <label className="field">Password<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
            {askCode && <CodeField />}
            <button className="button primary full" type="submit" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</button>
          </form>
          <p className="signin-foot muted">Staff accounts are provisioned by a VitalsGo administrator.</p>
        </section>
        <aside className="signin-art">
          <div className="art-card">
            <span className="art-cross">✚</span>
            <p className="eyebrow">Hospital workspace</p>
            <h2>Manage requests,<br />doctors and profile.</h2>
            <div className="art-rule"><span /><span /><span /></div>
          </div>
          <p className="muted">Only add details you are allowed to share.</p>
        </aside>
      </main>
    );
  }

  const counts = dashboard?.appointmentCounts ?? {};
  const metrics = [
    { label: "Doctors", value: dashboard?.doctors ?? 0, note: "Verified at this hospital" },
    { label: "Requested", value: counts.requested ?? 0, note: "Awaiting your response" },
    { label: "Confirmed", value: counts.confirmed ?? 0, note: "Upcoming visits" },
    { label: "Completed", value: counts.completed ?? 0, note: "Past visits" },
  ];

  return (
    <div className="portal-shell">
      <aside className="sidebar">
        <div className="brand"><span className="vg-wordmark">Vitals<span>Go</span><i>.</i></span></div>
        <p className="workspace-label">WORKSPACE</p>
        <div className="hospital-switcher">
          <span className="hospital-mini">{initials(dashboard?.hospital.name ?? "Hospital")}</span>
          <span><strong>{dashboard?.hospital.name ?? "Hospital"}</strong><small>{dashboard?.hospital.city ?? ""}</small></span>
        </div>
        <nav className="side-nav" aria-label="Provider sections">
          <p className="nav-section-label">MANAGE</p>
          {pages.map((item) => (
            <button key={item.name} className={`side-link ${page === item.name ? "active" : ""}`} onClick={() => selectPage(item.name)} aria-current={page === item.name ? "page" : undefined}>
              <span className="nav-glyph">{item.glyph}</span>{item.name}
              {item.name === "Appointments" && (counts.requested ?? 0) > 0 && <span className="nav-count">{counts.requested}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="support-card"><span className="support-icon">?</span><span><strong>Need help?</strong><small>VitalsGo partner support</small></span></div>
          <button className="button secondary full signout-link" onClick={() => void signOut()}>Sign out</button>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <button className="mobile-menu-button" aria-label="Menu" onClick={() => setMobileNav((v) => !v)}>☰</button>
          <div className="breadcrumbs"><span>{dashboard?.hospital.name ?? "Workspace"}</span><span>›</span><strong>{page}</strong></div>
          <div className="topbar-actions">
            {hospital?.isSample && <span className="offline-pill"><i />Sample hospital</span>}
            <button className="account-button" onClick={() => selectPage("Hospital profile")}><span className="account-avatar">{initials(dashboard?.hospital.name ?? "H")}</span><span>Hospital staff</span><span>▾</span></button>
          </div>
        </header>

        {mobileNav && (
          <div className="mobile-menu">
            {pages.map((item) => <button key={item.name} className={page === item.name ? "active" : ""} onClick={() => selectPage(item.name)}><span className="nav-glyph">{item.glyph}</span>{item.name}</button>)}
          </div>
        )}

        <main className="page-content">
          <div className="page-heading">
            <div><h1>{page}</h1><p className="muted">{page === "Overview" ? "Your hospital workspace at a glance." : page === "Appointments" ? "Respond to traveler appointment requests." : page === "Shared records" ? "Documents travelers chose to share with your hospital." : page === "Doctors" ? "Add doctors and choose when they can be booked." : page === "Security" ? "Protect your own sign-in." : "Keep your hospital's public details current."}</p></div>
          </div>

          {error && <div className="notice-card peach-notice" role="alert"><span className="notice-icon">!</span><div><strong>Something went wrong</strong><p>{error}</p></div></div>}
          {message && <div className="notice-card" role="status"><span className="notice-icon">✓</span><div><strong>Saved</strong><p>{message}</p></div></div>}
          {loading && <div className="notice-card" role="status"><span className="notice-icon">…</span><div><strong>Loading</strong><p>Fetching your hospital workspace.</p></div></div>}
          {!loading && !dashboard && !error && <div className="content-card"><div className="empty-state"><span className="empty-icon">⚕</span><strong>No workspace</strong><span>No hospital organization is associated with this account.</span></div></div>}

          {dashboard && page === "Overview" && <>
            <div className="metric-grid">
              {metrics.map((m, i) => <div className="metric-card" key={m.label}><span className={`metric-icon ${metricTones[i % metricTones.length]}`}>●</span><span className="metric-label">{m.label}</span><strong>{m.value}</strong><small>{m.note}</small></div>)}
            </div>
            <div className="content-card">
              <div className="section-heading"><div><h2>Appointment requests</h2><p>Review and respond from the Appointments tab.</p></div><button className="text-button" onClick={() => selectPage("Appointments")}>Open →</button></div>
              {appointments.length === 0 ? <div className="empty-state"><span className="empty-icon">▤</span><strong>No requests yet</strong><span>Traveler requests will appear here.</span></div>
                : <div className="table-wrap"><table><thead><tr><th>Reference</th><th>Patient</th><th>When</th><th>Status</th></tr></thead><tbody>{appointments.slice(0, 5).map((a) => <tr key={a.id}><td><strong>{a.reference}</strong></td><td>{a.patientName}<small>{a.doctorName}</small></td><td>{formatTime(a.startsAt)}</td><td><span className={`status-badge ${a.status}`}>{a.status}</span></td></tr>)}</tbody></table></div>}
            </div>
          </>}

          {dashboard && page === "Appointments" && <div className="content-card">
            <div className="section-heading"><div><h2>Appointment requests</h2><p>Requests sent by travelers in VitalsGo.</p></div></div>
            {appointments.length === 0 ? <div className="empty-state"><span className="empty-icon">▤</span><strong>No requests yet</strong><span>Traveler requests will appear here.</span></div>
              : <div className="table-wrap"><table><thead><tr><th>Reference</th><th>Patient</th><th>Doctor</th><th>When</th><th>Status</th><th>Update</th></tr></thead><tbody>{appointments.map((a) => <tr key={a.id}><td><strong>{a.reference}</strong></td><td>{a.patientName}</td><td>{a.doctorName}</td><td>{formatTime(a.startsAt)}</td><td><span className={`status-badge ${a.status}`}>{a.status}</span></td><td><select defaultValue="" onChange={(e) => { if (e.target.value) void updateAppointment(a.id, e.target.value); e.target.value = ""; }} aria-label={`Update ${a.reference}`}><option value="" disabled>Choose…</option><option value="CONFIRMED">Confirm</option><option value="REJECTED">Reject</option><option value="CANCELLED">Cancel</option><option value="COMPLETED">Complete</option></select></td></tr>)}</tbody></table></div>}
          </div>}

          {dashboard && page === "Shared records" && !error && (records === null
            ? <div className="notice-card" role="status"><span className="notice-icon">…</span><div><strong>Loading</strong><p>Fetching shared records.</p></div></div>
            : <div className="content-card">
              <div className="section-heading"><div><h2>Shared documents</h2><p>Patients can see when your hospital opens this list or downloads a file.</p></div></div>
              {records.length === 0 ? <div className="empty-state"><span className="empty-icon">▣</span><strong>Nothing shared right now</strong><span>Documents appear here while a traveler is sharing them.</span></div>
                : <div className="table-wrap"><table><thead><tr><th>Patient</th><th>Document</th><th>Reason</th><th>Shared until</th><th>File</th></tr></thead><tbody>{records.flatMap((grant) => grant.documents.map((doc) => <tr key={`${grant.consentId}-${doc.id}`}><td>{grant.patientName}</td><td><strong>{doc.title}</strong></td><td>{grant.purpose}</td><td>{grant.expiresAt ? formatTime(grant.expiresAt) : "Until stopped"}</td><td><button className="text-button" onClick={() => void downloadRecord(doc.id)}>Download</button></td></tr>))}</tbody></table></div>}
            </div>)}

          {page === "Security" && <TwoStepSettings api={api} />}

          {dashboard && page === "Doctors" && <DoctorsPage api={api} />}

          {dashboard && page === "Hospital profile" && hospital && <div className="profile-layout">
            <section className="content-card profile-summary">
              <span className="hospital-monogram">{initials(hospital.name)}</span>
              <p className="eyebrow">Hospital</p>
              <h2>{hospital.name}</h2>
              <p className="muted">{hospital.address}, {hospital.city}</p>
              <span className={`status-badge ${hospital.verificationStatus.toLowerCase()}`}>{hospital.verificationStatus}</span>
            </section>
            <form className="form-card" onSubmit={saveHospital}>
              <h2>Edit profile</h2>
              <div className="form-grid">
                <label className="field">Hospital name<input name="name" defaultValue={hospital.name} required /></label>
                <label className="field">City<input name="city" defaultValue={hospital.city} required /></label>
                <label className="field full-span">Address<input name="address" defaultValue={hospital.address} required /></label>
                <label className="field">Phone<input name="phone" defaultValue={hospital.phone ?? ""} /></label>
                <label className="field">Email<input name="email" type="email" defaultValue={hospital.email ?? ""} /></label>
              </div>
              <button className="button primary" type="submit">Save profile</button>
            </form>
          </div>}
        </main>

        <footer className="portal-footer"><span>VitalsGo hospital portal</span><span>Only documents travelers share are shown, and each view is recorded.</span></footer>
      </div>

      <nav className="mobile-bottom-nav" aria-label="Provider sections">
        {pages.map((item) => <button key={item.name} className={page === item.name ? "active" : ""} onClick={() => selectPage(item.name)}><span>{item.glyph}</span><small>{item.name === "Hospital profile" ? "Profile" : item.name === "Shared records" ? "Records" : item.name}</small></button>)}
      </nav>
    </div>
  );
}
