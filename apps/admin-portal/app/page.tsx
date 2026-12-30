"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { ApiClientError, createApiClient, websiteSession } from "@vitalsgo/api-client";
import { CodeField, needsCode, TwoStepSettings } from "@vitalsgo/web-ui";
import { SupportThread } from "../components/SupportThread";

type Section = "Overview" | "Doctors" | "Organizations" | "Staff" | "Reviews" | "Support" | "Security";
type PendingDoctor = {
  id: string;
  name: string;
  qualifications: string | null;
  registrationNumber: string | null;
  medicalCouncil: string | null;
  hprId: string | null;
  source: "government_registry" | "hospital";
  specialty: { name: string } | null;
  hospital: { name: string; city: string };
};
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
type StaffLogin = {
  id: string;
  email: string | null;
  role: string;
  organization: { name: string; city: string } | null;
  twoFactorEnabled: boolean;
};
type PendingReview = {
  id: string;
  rating: number;
  comment: string | null;
  hospital: { name: string; city: string } | null;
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
  background: "var(--vg-surface)",
  border: "1px solid var(--vg-border)",
  borderRadius: 14,
  padding: 20,
  marginBottom: 16,
} as const;
const buttonStyle = { marginRight: 8, marginBottom: 8 } as const;

export default function AdminPortal() {
  const api = useMemo(() => createApiClient({ website: "admin" }), []);
  const [signedIn, setSignedIn] = useState(false);
  const [section, setSection] = useState<Section>("Overview");
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [organizations, setOrganizations] = useState<{ hospitals: Organization[]; accommodations: Organization[] }>({ hospitals: [], accommodations: [] });
  const [verifications, setVerifications] = useState<Verification[]>([]);
  const [organizationType, setOrganizationType] = useState<"hospital" | "accommodation">("hospital");
  const [doctors, setDoctors] = useState<PendingDoctor[]>([]);
  const [staff, setStaff] = useState<StaffLogin[]>([]);
  const [reviews, setReviews] = useState<PendingReview[]>([]);
  const [askCode, setAskCode] = useState(false);
  const [message, setMessage] = useState("");
  const [authError, setAuthError] = useState("");
  const [dataError, setDataError] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadData() {
    setLoading(true);
    setDataError("");
    try {
      const [summary, support, directory, applications, waiting, logins, newReviews] = await Promise.all([
        api.admin.dashboard<Dashboard>(),
        api.admin.supportTickets<{ items: Ticket[] }>(),
        api.admin.organizations<{ hospitals: Organization[]; accommodations: Organization[] }>(),
        api.admin.verificationApplications<{ items: Verification[] }>(),
        api.admin.doctors<{ items: PendingDoctor[] }>(),
        api.admin.staff<{ items: StaffLogin[] }>(),
        api.admin.reviews<{ items: PendingReview[] }>(),
      ]);
      setDashboard(summary);
      setTickets(support.items);
      setOrganizations(directory);
      setVerifications(applications.items);
      setDoctors(waiting.items);
      setStaff(logins.items);
      setReviews(newReviews.items);
      setSignedIn(true);
    } catch (reason) {
      // Only a rejected session signs the administrator out, not a network problem.
      if (reason instanceof ApiClientError && [401, 403].includes(reason.statusCode)) {
        setSignedIn(false);
        websiteSession.forget();
      }
      setDataError(reason instanceof ApiClientError
        ? reason.message
        : "Admin data could not be loaded. Check the API connection.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (websiteSession.exists()) void websiteSession.upgrade(api).then(loadData);
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setAuthError("");
    const form = new FormData(event.currentTarget);
    try {
      const session = await api.auth.login<{
        access?: { platformRole: string };
      }>({
        email: String(form.get("email") ?? "").trim(),
        password: String(form.get("password") ?? ""),
        ...(form.get("code") ? { code: String(form.get("code")).trim() } : {}),
      });
      if (session.access?.platformRole !== "ADMIN") {
        await api.auth.logout().catch(() => undefined);
        throw new Error("This account is not authorized for the VitalsGo admin portal.");
      }
      websiteSession.remember();
      setAskCode(false);
      await loadData();
    } catch (reason) {
      websiteSession.forget();
      if (needsCode(reason)) setAskCode(true);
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
    const payload = Object.fromEntries([...form.entries()].filter(([, value]) => value !== ""));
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

  async function reviewDoctor(doctor: PendingDoctor, status: "VERIFIED" | "REJECTED") {
    setDataError("");
    setMessage("");
    try {
      await api.admin.reviewDoctor(doctor.id, status);
      await loadData();
      setMessage(`${doctor.name} was ${status === "VERIFIED" ? "approved" : "rejected"}.`);
    } catch (reason) {
      setDataError(reason instanceof ApiClientError ? reason.message : "The decision could not be saved.");
    }
  }

  async function createStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setDataError("");
    setMessage("");
    try {
      await api.admin.createStaff({
        hospitalId: form.get("hospitalId"),
        email: String(form.get("email")).trim(),
        password: form.get("password"),
        role: form.get("role"),
      });
      formElement.reset();
      await loadData();
      setMessage("Staff login created. Give them the password privately. They can choose their own with “Forgot password” on the traveler website.");
    } catch (reason) {
      setDataError(reason instanceof ApiClientError
        ? reason.message
        : "The staff login could not be created.");
    }
  }

  async function removeStaff(login: StaffLogin) {
    if (!window.confirm(`Remove the login ${login.email} from ${login.organization?.name ?? "this organization"}? They will be signed out straight away.`)) return;
    setDataError("");
    setMessage("");
    try {
      await api.admin.removeStaff(login.id);
      await loadData();
      setMessage(`${login.email} can no longer sign in.`);
    } catch (reason) {
      setDataError(reason instanceof ApiClientError ? reason.message : "The login could not be removed.");
    }
  }

  async function checkReview(review: PendingReview, status: "PUBLISHED" | "REJECTED") {
    setDataError("");
    setMessage("");
    try {
      await api.admin.checkReview(review.id, status);
      await loadData();
      setMessage(status === "PUBLISHED" ? "The review is now shown to travelers." : "The review was rejected and will not be shown.");
    } catch (reason) {
      setDataError(reason instanceof ApiClientError ? reason.message : "The decision could not be saved.");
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
    websiteSession.forget();
    setSignedIn(false);
    setDashboard(null);
    setTickets([]);
    setDataError("");
  }

  if (!signedIn) {
    return (
      <main className="admin-page" style={{ maxWidth: 480, margin: "8vh auto", padding: 24 }}>
        <section style={cardStyle}>
          <p><span className="vg-wordmark">Vitals<span>Go</span><i>.</i></span></p>
          <h1>Administrator sign in</h1>
          <p>Sign in with a provisioned platform administrator account.</p>
          {(authError || dataError) && <p role="alert">{authError || dataError}</p>}
          <form onSubmit={signIn}>
            <label style={{ display: "grid", gap: 6, marginBottom: 14 }}>Work email<input name="email" type="email" autoComplete="username" required /></label>
            <label style={{ display: "grid", gap: 6, marginBottom: 14 }}>Password<input name="password" type="password" autoComplete="current-password" required /></label>
            {askCode && <div style={{ marginBottom: 14 }}><CodeField /></div>}
            <button type="submit" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="admin-page" style={{ maxWidth: 1100, margin: "0 auto", padding: 24 }}>
      <header style={{ ...cardStyle, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
        <div><p><span className="vg-wordmark">Vitals<span>Go</span><i>.</i></span></p><h1>Platform operations</h1></div>
        <button type="button" onClick={() => void signOut()}>Sign out</button>
      </header>
      <nav aria-label="Admin portal" style={{ marginBottom: 16 }}>
        {(["Overview", "Doctors", "Organizations", "Staff", "Reviews", "Support", "Security"] as Section[]).map((item) => <button key={item} type="button" style={buttonStyle} aria-current={section === item ? "page" : undefined} onClick={() => { setSection(item); setMessage(""); }}>{item}{item === "Doctors" && doctors.length > 0 ? ` (${doctors.length})` : ""}{item === "Reviews" && reviews.length > 0 ? ` (${reviews.length})` : ""}</button>)}
        <button type="button" style={buttonStyle} onClick={() => void loadData()} disabled={loading}>Refresh</button>
      </nav>
      {dataError && <p role="alert">{dataError}</p>}
      {message && <p role="status">{message}</p>}
      {loading && <p role="status">Loading live admin data…</p>}
      {section === "Doctors" && <section style={cardStyle}>
        <h2>Doctors waiting for approval</h2>
        <p>Before approving, check the registration number with the medical council, and check with the hospital that the doctor works there.</p>
        {doctors.length === 0 ? <p>No doctors are waiting.</p> : doctors.map((doctor) => <article key={doctor.id} style={{ borderTop: "1px solid var(--vg-border)", padding: "14px 0" }}>
          <strong>{doctor.name}</strong> · {doctor.specialty?.name ?? "No specialty"}
          <p>{doctor.hospital.name}, {doctor.hospital.city}</p>
          <p>{doctor.qualifications ?? "No qualifications"} · Reg. {doctor.registrationNumber ?? "missing"} · {doctor.medicalCouncil ?? "No council"}</p>
          <p>{doctor.source === "government_registry" ? `Details from the government registry (${doctor.hprId})` : "Details typed in by the hospital"}</p>
          <button type="button" style={buttonStyle} onClick={() => void reviewDoctor(doctor, "VERIFIED")}>Approve</button>
          <button type="button" style={buttonStyle} onClick={() => void reviewDoctor(doctor, "REJECTED")}>Reject</button>
        </article>)}
      </section>}
      {section === "Security" && <TwoStepSettings api={api} />}
      {section === "Reviews" && <section style={cardStyle}>
        <h2>Reviews waiting to be checked</h2>
        <p>Reject a review that names a person, describes someone’s health, or is abusive. Do not reject one only because it is negative.</p>
        {reviews.length === 0 ? <p>No reviews are waiting.</p> : reviews.map((review) => <article key={review.id} style={{ borderTop: "1px solid var(--vg-border)", padding: "14px 0" }}>
          <strong>{review.hospital?.name ?? "Hospital"}</strong> · {review.rating} of 5 stars
          <p style={{ whiteSpace: "pre-wrap" }}>{review.comment ?? "No comment"}</p>
          <button type="button" style={buttonStyle} onClick={() => void checkReview(review, "PUBLISHED")}>Publish</button>
          <button type="button" style={buttonStyle} onClick={() => void checkReview(review, "REJECTED")}>Reject</button>
        </article>)}
      </section>}
      {section === "Staff" && <section style={cardStyle}>
        <h2>Staff logins</h2>
        {staff.length === 0 ? <p>No staff logins yet.</p> : staff.map((login) => <article key={login.id} style={{ borderTop: "1px solid var(--vg-border)", padding: "14px 0", display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between", alignItems: "center" }}>
          <div><strong>{login.email}</strong><p style={{ margin: 0 }}>{login.organization?.name ?? "Organization"} · {login.role.toLowerCase()} · two-step sign-in {login.twoFactorEnabled ? "on" : "off"}</p></div>
          <button type="button" onClick={() => void removeStaff(login)}>Remove login</button>
        </article>)}
      </section>}
      {section === "Staff" && <section style={cardStyle}>
        <h2>Create a hospital staff login</h2>
        <form onSubmit={createStaff}>
          <label style={{ display: "grid", gap: 6, maxWidth: 480, marginBottom: 14 }}>Hospital<select name="hospitalId" required defaultValue=""><option value="" disabled>Choose a hospital</option>{organizations.hospitals.map((item) => <option key={item.id} value={item.id}>{item.name}, {item.city}</option>)}</select></label>
          <label style={{ display: "grid", gap: 6, maxWidth: 480, marginBottom: 14 }}>Role<select name="role" defaultValue="MANAGER"><option value="MANAGER">Manager: doctors, times, bookings and shared records</option><option value="CLINICIAN">Clinician: bookings and shared records</option><option value="STAFF">Front desk: bookings only</option></select></label>
          <label style={{ display: "grid", gap: 6, maxWidth: 480, marginBottom: 14 }}>Email<input name="email" type="email" required maxLength={254} autoComplete="off" /></label>
          <label style={{ display: "grid", gap: 6, maxWidth: 480, marginBottom: 14 }}>First password (at least 12 characters)<input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" /></label>
          <button type="submit" disabled={loading}>Create login</button>
        </form>
      </section>}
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
        {tickets.length === 0 ? <p>No support requests have been received.</p> : tickets.map((ticket) => <article key={ticket.id} style={{ borderTop: "1px solid var(--vg-border)", padding: "16px 0" }}>
          <h3>{ticket.subject}</h3>
          <p>{ticket.traveler}{ticket.email ? ` · ${ticket.email}` : ""} · {ticket.status.replaceAll("_", " ")}</p>
          <SupportThread api={api} ticketId={ticket.id} latest={ticket.message} closed={ticket.status === "CLOSED"} onReplied={() => void loadData()} />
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
              return <article key={application.id} style={{ borderTop: "1px solid var(--vg-border)", padding: "14px 0" }}>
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
