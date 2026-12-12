"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { ApiClientError, createApiClient } from "@vitalsgo/api-client";

type Section = "Overview" | "Support" | "Organizations";
type Organization = {
  id: string;
  name: string;
  city: string;
  country: string;
  verificationStatus: string;
};
type Verification = {
  id: string;
  entityType: "HOSPITAL" | "ACCOMMODATION";
  status: string;
  hospital: Organization | null;
  accommodation: Organization | null;
};
type Dashboard = {
  users: number;
  hospitals: number;
  accommodations: number;
  pendingVerifications: number;
  openTickets: number;
  dataSource: string;
};
type Ticket = {
  id: string;
  subject: string;
  status: "OPEN" | "IN_PROGRESS" | "WAITING" | "RESOLVED" | "CLOSED";
  traveler: string;
  email: string | null;
  message: string;
  updatedAt: string;
};

const cardStyle = {
  background: "#fff",
  border: "1px solid #e6e9ed",
  borderRadius: 16,
  padding: 20,
  marginBottom: 16,
} as const;
const buttonStyle = { padding: "9px 14px", marginRight: 8, cursor: "pointer" } as const;

export default function AdminPortal() {
  const api = useMemo(() => createApiClient({
    getAccessToken: () => localStorage.getItem("vitalsgo.accessToken") ?? undefined,
  }), []);
  const [signedIn, setSignedIn] = useState(false);
  const [section, setSection] = useState<Section>("Overview");
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [organizations, setOrganizations] = useState<{ hospitals: Organization[]; accommodations: Organization[] }>({ hospitals: [], accommodations: [] });
  const [verifications, setVerifications] = useState<Verification[]>([]);
  const [organizationType, setOrganizationType] = useState<"hospital" | "accommodation">("hospital");
  const [authError, setAuthError] = useState("");
  const [dataError, setDataError] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadData() {
    setLoading(true);
    setDataError("");
    try {
      const [summary, support, directory, applications] = await Promise.all([
        api.admin.dashboard<Dashboard>(),
        api.admin.supportTickets<{ items: Ticket[] }>(),
        api.admin.organizations<{ hospitals: Organization[]; accommodations: Organization[] }>(),
        api.admin.verificationApplications<{ items: Verification[] }>(),
      ]);
      setDashboard(summary);
      setTickets(support.items);
      setOrganizations(directory);
      setVerifications(applications.items);
      setSignedIn(true);
    } catch (reason) {
      setSignedIn(false);
      localStorage.removeItem("vitalsgo.accessToken");
      setDataError(reason instanceof ApiClientError
        ? reason.message
        : "Admin data could not be loaded. Check the API connection.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (localStorage.getItem("vitalsgo.accessToken")) void loadData();
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setAuthError("");
    const form = new FormData(event.currentTarget);
    try {
      const session = await api.auth.login<{
        accessToken: string;
        access?: { platformRole: string };
      }>({
        email: String(form.get("email") ?? "").trim(),
        password: String(form.get("password") ?? ""),
      });
      if (session.access?.platformRole !== "ADMIN") {
        throw new Error("This account is not authorized for the VitalsGo admin portal.");
      }
      localStorage.setItem("vitalsgo.accessToken", session.accessToken);
      await loadData();
    } catch (reason) {
      localStorage.removeItem("vitalsgo.accessToken");
      setAuthError(reason instanceof ApiClientError || reason instanceof Error
        ? reason.message
        : "Admin sign-in failed.");
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(ticket: Ticket, status: Ticket["status"]) {
    setDataError("");
    try {
      await api.admin.updateSupportTicket(ticket.id, { status });
      await loadData();
    } catch (reason) {
      setDataError(reason instanceof ApiClientError
        ? reason.message
        : "The support ticket could not be updated.");
    }
  }

  async function createOrganization(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = Object.fromEntries(form.entries());
    setDataError("");
    try {
      if (organizationType === "hospital") {
        await api.admin.createHospital(payload);
      } else {
        await api.admin.createAccommodation(payload);
      }
      formElement.reset();
      await loadData();
    } catch (reason) {
      setDataError(reason instanceof ApiClientError
        ? reason.message
        : "The organization could not be registered.");
    }
  }

  async function reviewApplication(application: Verification, status: "VERIFIED" | "REJECTED") {
    setDataError("");
    try {
      await api.admin.reviewVerification(application.id, { status });
      await loadData();
    } catch (reason) {
      setDataError(reason instanceof ApiClientError
        ? reason.message
        : "The verification decision could not be saved.");
    }
  }

  async function signOut() {
    try {
      await api.auth.logout();
    } catch (reason) {
      if (!(reason instanceof ApiClientError && reason.statusCode === 401)) {
        setDataError("Sign-out could not be confirmed. Please try again.");
        return;
      }
    }
    localStorage.removeItem("vitalsgo.accessToken");
    setSignedIn(false);
    setDashboard(null);
    setTickets([]);
    setDataError("");
  }

  if (!signedIn) {
    return (
      <main style={{ maxWidth: 480, margin: "8vh auto", padding: 24 }}>
        <section style={cardStyle}>
          <p>VITALSGO · OPERATIONS</p>
          <h1>Administrator sign in</h1>
          <p>Sign in with a provisioned platform administrator account.</p>
          {(authError || dataError) && <p role="alert">{authError || dataError}</p>}
          <form onSubmit={signIn}>
            <label style={{ display: "grid", gap: 6, marginBottom: 14 }}>Work email<input name="email" type="email" autoComplete="username" required /></label>
            <label style={{ display: "grid", gap: 6, marginBottom: 14 }}>Password<input name="password" type="password" autoComplete="current-password" required /></label>
            <button type="submit" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: 24, color: "#20323b" }}>
      <header style={{ ...cardStyle, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
        <div><p>VITALSGO · ADMIN PORTAL</p><h1>Platform operations</h1></div>
        <button type="button" onClick={() => void signOut()}>Sign out</button>
      </header>
      <nav aria-label="Admin portal" style={{ marginBottom: 16 }}>
        {(["Overview", "Support", "Organizations"] as Section[]).map((item) => <button key={item} type="button" style={buttonStyle} aria-current={section === item ? "page" : undefined} onClick={() => setSection(item)}>{item}</button>)}
        <button type="button" style={buttonStyle} onClick={() => void loadData()} disabled={loading}>Refresh</button>
      </nav>
      {dataError && <p role="alert">{dataError}</p>}
      {loading && <p role="status">Loading live admin data…</p>}
      {section === "Overview" && dashboard && <section style={cardStyle}>
        <h2>Live overview</h2>
        <p>Data source: {dashboard.dataSource}</p>
        <ul>
          <li>Traveler accounts: {dashboard.users}</li>
          <li>Hospitals: {dashboard.hospitals}</li>
          <li>Accommodation listings: {dashboard.accommodations}</li>
          <li>Open support requests: {dashboard.openTickets}</li>
          <li>Pending verifications: {dashboard.pendingVerifications}</li>
        </ul>
      </section>}
      {section === "Support" && <section style={cardStyle}>
        <h2>Traveler support queue</h2>
        {tickets.length === 0 ? <p>No support requests have been received.</p> : tickets.map((ticket) => <article key={ticket.id} style={{ borderTop: "1px solid #e6e9ed", padding: "16px 0" }}>
          <h3>{ticket.subject}</h3>
          <p>{ticket.traveler}{ticket.email ? ` · ${ticket.email}` : ""} · {ticket.status.replaceAll("_", " ")}</p>
          <p>{ticket.message}</p>
          <label>Update status <select value={ticket.status} onChange={(event) => void updateStatus(ticket, event.target.value as Ticket["status"])}>
            <option value="OPEN">Open</option><option value="IN_PROGRESS">In progress</option><option value="WAITING">Waiting</option><option value="RESOLVED">Resolved</option><option value="CLOSED">Closed</option>
          </select></label>
        </article>)}
      </section>}
      {section === "Organizations" && <>
        <section style={cardStyle}>
          <h2>Register an organization</h2>
          <p>New records start as pending and must pass verification before being treated as verified.</p>
          <label style={{ display: "grid", gap: 6, maxWidth: 480, marginBottom: 14 }}>Organization type
            <select value={organizationType} onChange={(event) => setOrganizationType(event.target.value as "hospital" | "accommodation")}>
              <option value="hospital">Hospital</option><option value="accommodation">Accommodation</option>
            </select>
          </label>
          <form onSubmit={createOrganization}>
            <label style={{ display: "grid", gap: 6, maxWidth: 480, marginBottom: 14 }}>Name<input name="name" required maxLength={200} /></label>
            {organizationType === "accommodation" && <label style={{ display: "grid", gap: 6, maxWidth: 480, marginBottom: 14 }}>Category<input name="category" defaultValue="hotel" required maxLength={50} /></label>}
            {organizationType === "accommodation" && <label style={{ display: "grid", gap: 6, maxWidth: 480, marginBottom: 14 }}>Description<textarea name="description" maxLength={2000} /></label>}
            <label style={{ display: "grid", gap: 6, maxWidth: 480, marginBottom: 14 }}>Address<input name="address" required maxLength={500} /></label>
            <label style={{ display: "grid", gap: 6, maxWidth: 480, marginBottom: 14 }}>City<input name="city" required maxLength={100} /></label>
            <label style={{ display: "grid", gap: 6, maxWidth: 480, marginBottom: 14 }}>Country<input name="country" defaultValue="India" required maxLength={100} /></label>
            <label style={{ display: "grid", gap: 6, maxWidth: 480, marginBottom: 14 }}>Phone<input name="phone" maxLength={32} /></label>
            {organizationType === "hospital" && <label style={{ display: "grid", gap: 6, maxWidth: 480, marginBottom: 14 }}>Contact email<input name="email" type="email" maxLength={254} /></label>}
            <button type="submit" disabled={loading}>Register for verification</button>
          </form>
        </section>
        <section style={cardStyle}>
          <h2>Hospitals</h2>
          {organizations.hospitals.length === 0 ? <p>No hospitals have been registered.</p> : <ul>{organizations.hospitals.map((item) => <li key={item.id}>{item.name} · {item.city}, {item.country} · {item.verificationStatus}</li>)}</ul>}
          <h2>Accommodations</h2>
          {organizations.accommodations.length === 0 ? <p>No accommodations have been registered.</p> : <ul>{organizations.accommodations.map((item) => <li key={item.id}>{item.name} · {item.city}, {item.country} · {item.verificationStatus}</li>)}</ul>}
        </section>
        <section style={cardStyle}>
          <h2>Verification queue</h2>
          {verifications.filter((application) => application.status === "PENDING").length === 0
            ? <p>No applications are waiting for review.</p>
            : verifications.filter((application) => application.status === "PENDING").map((application) => {
              const organization = application.hospital ?? application.accommodation;
              return <article key={application.id} style={{ borderTop: "1px solid #e6e9ed", padding: "14px 0" }}>
                <strong>{organization?.name ?? application.entityType}</strong><p>{organization?.city}, {organization?.country} · {application.entityType.toLowerCase()}</p>
                <button type="button" style={buttonStyle} onClick={() => void reviewApplication(application, "VERIFIED")}>Approve verification</button>
                <button type="button" style={buttonStyle} onClick={() => void reviewApplication(application, "REJECTED")}>Reject</button>
              </article>;
            })}
        </section>
      </>}
      <footer><small>Traveler records and support details are available only to authorized administrators.</small></footer>
    </main>
  );
}
