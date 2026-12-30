"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ApiClientError, createApiClient, websiteSession } from "@vitalsgo/api-client";
import { CodeField, needsCode } from "@vitalsgo/web-ui";

type Section = "Overview" | "Reservations" | "Property profile" | "Inventory & rates";
type Dashboard = {
  property: { id: string; name: string; city: string; verificationStatus: string };
  roomTypes: number;
  reservationCounts: Record<string, number>;
};
type Reservation = {
  id: string;
  reference: string;
  guestName: string;
  roomType: string;
  checkIn: string;
  checkOut: string;
  guestCount: number;
  status: string;
};
type PropertyProfile = {
  id: string;
  name: string;
  description: string | null;
  address: string;
  city: string;
  phone: string | null;
  amenities: string[];
  verificationStatus: string;
};
type InventoryItem = {
  id: string;
  roomType: { id: string; name: string; capacity: number };
  date: string;
  availableCount: number;
};
type Rate = {
  id: string;
  roomType: { id: string; name: string };
  startsOn: string;
  endsOn: string;
  amount: string;
  currency: string;
  taxIncluded: boolean;
};

const sections: { name: Section; glyph: string; short: string }[] = [
  { name: "Overview", glyph: "▦", short: "Overview" },
  { name: "Reservations", glyph: "▤", short: "Stays" },
  { name: "Property profile", glyph: "⚙", short: "Profile" },
  { name: "Inventory & rates", glyph: "▥", short: "Rates" },
];

const metricTones = ["aqua", "peach", "lilac", "green"] as const;

function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "P";
}

export default function PropertyPortal() {
  const api = useMemo(() => createApiClient({ website: "property" }), []);
  const [signedIn, setSignedIn] = useState(false);
  const [section, setSection] = useState<Section>("Overview");
  const [mobileNav, setMobileNav] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [askCode, setAskCode] = useState(false);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [profile, setProfile] = useState<PropertyProfile | null>(null);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [rates, setRates] = useState<Rate[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadWorkspace() {
    setLoading(true);
    setError("");
    try {
      const [summary, reservationData, profileData, inventoryData, rateData] = await Promise.all([
        api.property.dashboard<Dashboard>(),
        api.property.reservations<{ items: Reservation[] }>(),
        api.property.profile<PropertyProfile>(),
        api.property.inventory<{ items: InventoryItem[] }>(),
        api.property.rates<{ items: Rate[] }>(),
      ]);
      setDashboard(summary);
      setReservations(reservationData.items);
      setProfile(profileData);
      setInventory(inventoryData.items);
      setRates(rateData.items);
    } catch (reason) {
      // A sign-in that ended, or a login that was removed, goes back to the sign-in page.
      if (reason instanceof ApiClientError && reason.statusCode === 401) {
        websiteSession.forget();
        setSignedIn(false);
      }
      setError(reason instanceof ApiClientError
        ? reason.message
        : "The property workspace could not be loaded. Check the API connection.");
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
    setReservations([]);
    setProfile(null);
    setInventory([]);
    setRates([]);
    setError("");
  }

  async function updateReservation(id: string, status: string) {
    setError("");
    setMessage("");
    try {
      await api.property.updateReservationStatus(id, { status });
      setMessage("Reservation status saved.");
      await loadWorkspace();
    } catch (reason) {
      setError(reason instanceof ApiClientError ? reason.message : "The reservation update could not be saved.");
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    setMessage("");
    try {
      const saved = await api.property.updateProfile<PropertyProfile>({
        name: String(form.get("name") ?? "").trim(),
        description: String(form.get("description") ?? "").trim() || null,
        address: String(form.get("address") ?? "").trim(),
        city: String(form.get("city") ?? "").trim(),
        phone: String(form.get("phone") ?? "").trim() || null,
        amenities: String(form.get("amenities") ?? "").split(",").map((item) => item.trim()).filter(Boolean),
      });
      setProfile(saved);
      setMessage("Property profile saved.");
    } catch (reason) {
      setError(reason instanceof ApiClientError ? reason.message : "The property profile could not be saved.");
    }
  }

  function selectSection(next: Section) {
    setSection(next);
    setMobileNav(false);
  }

  if (!signedIn) {
    return (
      <main className="signin-page">
        <section className="signin-panel">
          <div className="brand signin-brand"><span className="vg-wordmark">Vitals<span>Go</span><i>.</i></span></div>
          <span className="demo-label"><span />Property portal · demo</span>
          <p className="eyebrow">Property team</p>
          <h1>Sign in to your workspace</h1>
          <p className="muted">Use an account provisioned for a property organization.</p>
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
            <span className="art-cross">⌂</span>
            <p className="eyebrow">Property workspace</p>
            <h2>Manage stays,<br />rates and profile.</h2>
            <div className="art-rule"><span /><span /><span /></div>
          </div>
          <p className="muted">Synthetic preview — reservation requests are not payments.</p>
        </aside>
      </main>
    );
  }

  const counts = dashboard?.reservationCounts ?? {};
  const metrics = [
    { label: "Room types", value: dashboard?.roomTypes ?? 0, note: "Listed at this property" },
    { label: "Requested", value: counts.requested ?? counts.pending_property_confirmation ?? 0, note: "Awaiting your response" },
    { label: "Confirmed", value: counts.confirmed ?? 0, note: "Upcoming stays" },
    { label: "Completed", value: counts.completed ?? 0, note: "Past stays" },
  ];

  return (
    <div className="portal-shell">
      <aside className="sidebar">
        <div className="brand"><span className="vg-wordmark">Vitals<span>Go</span><i>.</i></span></div>
        <p className="workspace-label">WORKSPACE</p>
        <div className="hospital-switcher">
          <span className="hospital-mini">{initials(dashboard?.property.name ?? "Property")}</span>
          <span><strong>{dashboard?.property.name ?? "Property"}</strong><small>{dashboard?.property.city ?? ""}</small></span>
        </div>
        <nav className="side-nav" aria-label="Property sections">
          <p className="nav-section-label">MANAGE</p>
          {sections.map((item) => (
            <button key={item.name} className={`side-link ${section === item.name ? "active" : ""}`} onClick={() => selectSection(item.name)} aria-current={section === item.name ? "page" : undefined}>
              <span className="nav-glyph">{item.glyph}</span>{item.name}
              {item.name === "Reservations" && (metrics[1].value) > 0 && <span className="nav-count">{metrics[1].value}</span>}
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
          <div className="breadcrumbs"><span>{dashboard?.property.name ?? "Workspace"}</span><span>›</span><strong>{section}</strong></div>
          <div className="topbar-actions">
            <span className="offline-pill"><i />Demo</span>
            <button className="account-button" onClick={() => selectSection("Property profile")}><span className="account-avatar">{initials(dashboard?.property.name ?? "P")}</span><span>Property staff</span><span>▾</span></button>
          </div>
        </header>

        {mobileNav && (
          <div className="mobile-menu">
            {sections.map((item) => <button key={item.name} className={section === item.name ? "active" : ""} onClick={() => selectSection(item.name)}><span className="nav-glyph">{item.glyph}</span>{item.name}</button>)}
          </div>
        )}

        <main className="page-content">
          <div className="page-heading">
            <div><h1>{section}</h1><p className="muted">{section === "Overview" ? "Your property workspace at a glance." : section === "Reservations" ? "Respond to traveler stay requests." : section === "Property profile" ? "Keep your property's public details current." : "Synthetic room availability and indicative rates."}</p></div>
            <span className="demo-label"><span />Demo data</span>
          </div>

          {error && <div className="notice-card peach-notice" role="alert"><span className="notice-icon">!</span><div><strong>Something went wrong</strong><p>{error}</p></div></div>}
          {message && <div className="notice-card" role="status"><span className="notice-icon">✓</span><div><strong>Saved</strong><p>{message}</p></div></div>}
          {loading && <div className="notice-card" role="status"><span className="notice-icon">…</span><div><strong>Loading</strong><p>Fetching your property workspace.</p></div></div>}
          {!loading && !dashboard && !error && <div className="content-card"><div className="empty-state"><span className="empty-icon">⌂</span><strong>No workspace</strong><span>No property organization is associated with this account.</span></div></div>}

          {dashboard && section === "Overview" && <>
            <div className="metric-grid">
              {metrics.map((m, i) => <div className="metric-card" key={m.label}><span className={`metric-icon ${metricTones[i % metricTones.length]}`}>●</span><span className="metric-label">{m.label}</span><strong>{m.value}</strong><small>{m.note}</small></div>)}
            </div>
            <div className="content-card">
              <div className="section-heading"><div><h2>Reservation requests</h2><p>Review and respond from the Reservations tab.</p></div><button className="text-button" onClick={() => selectSection("Reservations")}>Open →</button></div>
              {reservations.length === 0 ? <div className="empty-state"><span className="empty-icon">▤</span><strong>No requests yet</strong><span>Traveler stay requests will appear here.</span></div>
                : <div className="table-wrap"><table><thead><tr><th>Reference</th><th>Guest</th><th>Stay</th><th>Status</th></tr></thead><tbody>{reservations.slice(0, 5).map((r) => <tr key={r.id}><td><strong>{r.reference}</strong></td><td>{r.guestName}<small>{r.roomType}</small></td><td>{r.checkIn} → {r.checkOut}</td><td><span className={`status-badge ${r.status}`}>{r.status.replace(/_/g, " ")}</span></td></tr>)}</tbody></table></div>}
            </div>
          </>}

          {dashboard && section === "Reservations" && <div className="content-card">
            <div className="section-heading"><div><h2>Reservation requests</h2><p>Synthetic stay requests from the traveler app.</p></div></div>
            {reservations.length === 0 ? <div className="empty-state"><span className="empty-icon">▤</span><strong>No requests yet</strong><span>Traveler stay requests will appear here.</span></div>
              : <div className="table-wrap"><table><thead><tr><th>Reference</th><th>Guest</th><th>Room</th><th>Stay</th><th>Guests</th><th>Status</th><th>Update</th></tr></thead><tbody>{reservations.map((r) => <tr key={r.id}><td><strong>{r.reference}</strong></td><td>{r.guestName}</td><td>{r.roomType}</td><td>{r.checkIn} → {r.checkOut}</td><td>{r.guestCount}</td><td><span className={`status-badge ${r.status}`}>{r.status.replace(/_/g, " ")}</span></td><td><select defaultValue="" onChange={(e) => { if (e.target.value) void updateReservation(r.id, e.target.value); e.target.value = ""; }} aria-label={`Update ${r.reference}`}><option value="" disabled>Choose…</option><option value="CONFIRMED">Confirm</option><option value="REJECTED">Reject</option><option value="CANCELLED">Cancel</option><option value="COMPLETED">Complete</option></select></td></tr>)}</tbody></table></div>}
          </div>}

          {dashboard && section === "Property profile" && profile && <div className="profile-layout">
            <section className="content-card profile-summary">
              <span className="hospital-monogram">{initials(profile.name)}</span>
              <p className="eyebrow">Property</p>
              <h2>{profile.name}</h2>
              <p className="muted">{profile.address}, {profile.city}</p>
              <span className={`status-badge ${profile.verificationStatus.toLowerCase()}`}>{profile.verificationStatus}</span>
            </section>
            <form className="form-card" onSubmit={saveProfile}>
              <h2>Edit profile</h2>
              <div className="form-grid">
                <label className="field">Property name<input name="name" defaultValue={profile.name} required /></label>
                <label className="field">City<input name="city" defaultValue={profile.city} required /></label>
                <label className="field full-span">Description<textarea name="description" defaultValue={profile.description ?? ""} rows={2} /></label>
                <label className="field full-span">Address<input name="address" defaultValue={profile.address} required /></label>
                <label className="field">Phone<input name="phone" defaultValue={profile.phone ?? ""} /></label>
                <label className="field">Amenities (comma separated)<input name="amenities" defaultValue={profile.amenities.join(", ")} /></label>
              </div>
              <button className="button primary" type="submit">Save profile</button>
            </form>
          </div>}

          {dashboard && section === "Inventory & rates" && <>
            <div className="content-card">
              <div className="section-heading"><div><h2>Room availability</h2><p>Synthetic inventory.</p></div></div>
              {inventory.length === 0 ? <div className="empty-state"><span className="empty-icon">▥</span><strong>No inventory</strong><span>No room inventory has been configured.</span></div>
                : <div className="table-wrap"><table><thead><tr><th>Room type</th><th>Date</th><th>Available</th></tr></thead><tbody>{inventory.slice(0, 20).map((i) => <tr key={i.id}><td><strong>{i.roomType.name}</strong><small>Up to {i.roomType.capacity} guests</small></td><td>{i.date}</td><td>{i.availableCount}</td></tr>)}</tbody></table></div>}
            </div>
            <div className="content-card">
              <div className="section-heading"><div><h2>Rates</h2><p>Indicative rates — not provider-confirmed.</p></div></div>
              {rates.length === 0 ? <div className="empty-state"><span className="empty-icon">▥</span><strong>No rates</strong><span>No rates have been configured.</span></div>
                : <div className="table-wrap"><table><thead><tr><th>Room type</th><th>Rate</th><th>Period</th><th>Tax</th></tr></thead><tbody>{rates.map((r) => <tr key={r.id}><td><strong>{r.roomType.name}</strong></td><td>{r.currency} {r.amount}</td><td>{r.startsOn} → {r.endsOn}</td><td>{r.taxIncluded ? "Included" : "Excluded"}</td></tr>)}</tbody></table></div>}
            </div>
          </>}
        </main>

        <footer className="portal-footer"><span>VitalsGo property portal · synthetic demo data</span><span>Reservation requests are not payment confirmations.</span></footer>
      </div>

      <nav className="mobile-bottom-nav" aria-label="Property sections">
        {sections.map((item) => <button key={item.name} className={section === item.name ? "active" : ""} onClick={() => selectSection(item.name)}><span>{item.glyph}</span><small>{item.short}</small></button>)}
      </nav>
    </div>
  );
}
