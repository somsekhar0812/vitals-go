"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ApiClientError, createApiClient } from "@vitalsgo/api-client";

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

const sections: Section[] = ["Overview", "Reservations", "Property profile", "Inventory & rates"];
const cardStyle = {
  background: "#fff",
  border: "1px solid #e6e9ed",
  borderRadius: 16,
  padding: 20,
  marginBottom: 16,
} as const;
const fieldStyle = { display: "grid", gap: 6, marginBottom: 14, maxWidth: 480 } as const;

export default function PropertyPortal() {
  const api = useMemo(() => createApiClient({
    getAccessToken: () => localStorage.getItem("vitalsgo.accessToken") ?? undefined,
  }), []);
  const [signedIn, setSignedIn] = useState(false);
  const [section, setSection] = useState<Section>("Overview");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
      setError(reason instanceof ApiClientError
        ? reason.message
        : "The property workspace could not be loaded. Check the API connection.");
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

  if (!signedIn) {
    return (
      <main style={{ maxWidth: 480, margin: "8vh auto", padding: 24 }}>
        <section style={cardStyle}>
          <p>VITALSGO · PROPERTY PORTAL</p>
          <h1>Property team sign in</h1>
          <p>Use an account provisioned for a property organization.</p>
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
      <header style={{ ...cardStyle, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
        <div><p>VITALSGO · PROPERTY PORTAL</p><h1>{dashboard?.property.name ?? "Property workspace"}</h1><p>{dashboard?.property.city ?? ""}</p></div>
        <button type="button" onClick={() => void signOut()}>Sign out</button>
      </header>
      <nav aria-label="Property portal" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        {sections.map((item) => <button key={item} type="button" aria-current={section === item ? "page" : undefined} onClick={() => setSection(item)}>{item}</button>)}
        <button type="button" onClick={() => void loadWorkspace()} disabled={loading}>Refresh</button>
      </nav>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      {loading && <p role="status">Loading property data…</p>}
      {!loading && !dashboard && !error && <section style={cardStyle}>No property workspace is associated with this account.</section>}
      {dashboard && section === "Overview" && <section style={cardStyle}>
        <h2>Overview</h2>
        <p>Verification status: {dashboard.property.verificationStatus}</p>
        <p>Room types: {dashboard.roomTypes}</p>
        <h3>Reservations</h3>
        {Object.keys(dashboard.reservationCounts).length === 0
          ? <p>No reservations have been requested.</p>
          : <ul>{Object.entries(dashboard.reservationCounts).map(([status, count]) => <li key={status}>{status}: {count}</li>)}</ul>}
      </section>}
      {dashboard && section === "Reservations" && <section style={cardStyle}>
        <h2>Reservations</h2>
        {reservations.length === 0 ? <p>No reservations have been requested.</p> : reservations.map((reservation) => <article key={reservation.id} style={{ borderTop: "1px solid #e6e9ed", padding: "14px 0" }}>
          <strong>{reservation.reference}</strong> · {reservation.guestName}<p>{reservation.roomType} · {reservation.checkIn} to {reservation.checkOut} · {reservation.guestCount} guest(s) · {reservation.status}</p>
          <label>Update status <select defaultValue="" onChange={(event) => event.target.value && void updateReservation(reservation.id, event.target.value)}>
            <option value="" disabled>Choose an action</option><option value="CONFIRMED">Confirm</option><option value="REJECTED">Reject</option><option value="CANCELLED">Cancel</option><option value="COMPLETED">Complete</option>
          </select></label>
        </article>)}
      </section>}
      {dashboard && section === "Property profile" && profile && <section style={cardStyle}>
        <h2>Property profile</h2><p>Verification: {profile.verificationStatus}</p>
        <form onSubmit={saveProfile}>
          <label style={fieldStyle}>Property name<input name="name" defaultValue={profile.name} required /></label>
          <label style={fieldStyle}>Description<textarea name="description" defaultValue={profile.description ?? ""} /></label>
          <label style={fieldStyle}>Address<input name="address" defaultValue={profile.address} required /></label>
          <label style={fieldStyle}>City<input name="city" defaultValue={profile.city} required /></label>
          <label style={fieldStyle}>Phone<input name="phone" defaultValue={profile.phone ?? ""} /></label>
          <label style={fieldStyle}>Amenities (comma separated)<input name="amenities" defaultValue={profile.amenities.join(", ")} /></label>
          <button type="submit">Save profile</button>
        </form>
      </section>}
      {dashboard && section === "Inventory & rates" && <section style={cardStyle}>
        <h2>Inventory & rates</h2>
        <h3>Room availability</h3>
        {inventory.length === 0 ? <p>No room inventory has been configured.</p> : <ul>{inventory.map((item) => <li key={item.id}>{item.roomType.name} · {item.date} · {item.availableCount} available</li>)}</ul>}
        <h3>Rates</h3>
        {rates.length === 0 ? <p>No rates have been configured.</p> : <ul>{rates.map((rate) => <li key={rate.id}>{rate.roomType.name} · {rate.currency} {rate.amount} · {rate.startsOn} to {rate.endsOn}{rate.taxIncluded ? " · tax included" : ""}</li>)}</ul>}
      </section>}
      <footer><small>Data is loaded from the VitalsGo API. Reservation requests are not payment confirmations.</small></footer>
    </main>
  );
}
