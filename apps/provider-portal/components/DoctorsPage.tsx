import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ApiClientError, type createApiClient } from "@vitalsgo/api-client";

type Doctor = {
  id: string;
  name: string;
  qualifications: string | null;
  biography: string | null;
  languages: string[];
  consultationFee: string | null;
  status: "PENDING" | "VERIFIED" | "REJECTED" | "SUSPENDED";
  isListed: boolean;
  source: "government_registry" | "hospital";
  registrationNumber: string | null;
  medicalCouncil: string | null;
  hprId: string | null;
  specialty: { id: string; name: string } | null;
};
type RegistryDoctor = { hprId: string; name: string; qualifications: string | null; registrationNumber: string; medicalCouncil: string };
type Slot = { id: string; startsAt: string; endsAt: string; status: "available" | "booked" };
type Specialty = { id: string; name: string };
type Api = ReturnType<typeof createApiClient>;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const STATUS_TEXT: Record<Doctor["status"], string> = {
  PENDING: "Waiting for VitalsGo approval",
  VERIFIED: "Approved",
  REJECTED: "Not approved",
  SUSPENDED: "Suspended",
};

function indiaDate(daysAhead: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() + daysAhead * 86_400_000));
}
function indiaTime(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function DoctorsPage({ api }: { api: Api }) {
  const [doctors, setDoctors] = useState<Doctor[] | null>(null);
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [registryConnected, setRegistryConnected] = useState(false);
  const [view, setView] = useState<{ kind: "list" } | { kind: "add" } | { kind: "edit" | "times"; id: string }>({ kind: "list" });
  const [found, setFound] = useState<RegistryDoctor | null>(null);
  const [byHand, setByHand] = useState(true);
  const [date, setDate] = useState(() => indiaDate(1));
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const act = async (work: () => Promise<string | void>) => {
    if (busy) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      setMessage((await work()) ?? "");
    } catch (reason) {
      setError(reason instanceof ApiClientError ? reason.message : "That did not work. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };
  const load = async () => {
    const [list, choices] = await Promise.all([
      api.provider.doctors<{ items: Doctor[]; registryConnected: boolean }>(),
      api.provider.specialties<{ items: Specialty[] }>(),
    ]);
    setDoctors(list.items);
    setRegistryConnected(list.registryConnected);
    setSpecialties(choices.items);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void act(load); }, []);

  const show = (next: typeof view) => { setView(next); setFound(null); setMessage(""); setError(""); };
  const loadSlots = async (id: string, day: string) => {
    setSlots(null);
    setSlots((await api.provider.slots<{ items: Slot[] }>(id, day)).items);
  };
  const openTimes = (id: string) => { show({ kind: "times", id }); void act(() => loadSlots(id, date)); };
  const listing = (form: FormData) => ({
    specialtyId: String(form.get("specialtyId")),
    consultationFee: String(form.get("consultationFee") ?? "").trim() || null,
    languages: String(form.get("languages") ?? "").split(",").map((item) => item.trim()).filter(Boolean),
    biography: String(form.get("biography") ?? "").trim() || null,
  });
  const identity = (form: FormData) => Object.fromEntries(
    ["name", "qualifications", "registrationNumber", "medicalCouncil"].map((field) => [field, String(form.get(field) ?? "").trim()]),
  );
  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void act(async () => {
      const saved = await api.provider.addDoctor<Doctor>({ ...(found ? { hprId: found.hprId } : identity(form)), ...listing(form) });
      await load();
      setFound(null);
      setView({ kind: "list" });
      return `${saved.name} was added. Travelers will see them after VitalsGo approves.`;
    });
  };
  const save = (event: FormEvent<HTMLFormElement>, doctor: Doctor) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void act(async () => {
      const saved = await api.provider.updateDoctor<Doctor>(doctor.id, { ...(doctor.source === "hospital" ? identity(form) : {}), ...listing(form) });
      await load();
      setView({ kind: "list" });
      return doctor.status === "VERIFIED" && saved.status === "PENDING" ? "Saved. VitalsGo needs to approve the changed details." : "Doctor saved.";
    });
  };
  const addTimes = (event: FormEvent<HTMLFormElement>, doctor: Doctor) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void act(async () => {
      const result = await api.provider.addSlots<{ added: number; skipped: number }>(doctor.id, {
        from: form.get("from"),
        to: form.get("to"),
        weekdays: form.getAll("weekday").map(Number),
        startTime: form.get("startTime"),
        endTime: form.get("endTime"),
        slotMinutes: Number(form.get("slotMinutes")),
      });
      await loadSlots(doctor.id, date);
      return `${result.added} appointment times added.${result.skipped ? ` ${result.skipped} were skipped because they overlap times you already have.` : ""}`;
    });
  };
  const removeTimes = (doctor: Doctor, ids: string[]) => act(async () => {
    const result = await api.provider.closeSlots<{ closed: number; notClosed: number }>(doctor.id, ids);
    await loadSlots(doctor.id, date);
    return result.notClosed ? `${result.closed} removed. ${result.notClosed} could not be removed because they are booked.` : `${result.closed} removed.`;
  });

  const notes = <>
    {error && <div className="notice-card peach-notice" role="alert"><span className="notice-icon">!</span><div><strong>Please check</strong><p>{error}</p></div></div>}
    {message && <div className="notice-card" role="status"><span className="notice-icon">✓</span><div><strong>Done</strong><p>{message}</p></div></div>}
  </>;
  const back = <button className="text-button" onClick={() => show({ kind: "list" })}>← All doctors</button>;
  const identityFields = (doctor?: Doctor) => <>
    <label className="field">Full name<input name="name" defaultValue={doctor?.name} required maxLength={150} placeholder="Dr. Asha Rao" /></label>
    <label className="field">Qualifications<input name="qualifications" defaultValue={doctor?.qualifications ?? ""} required maxLength={300} placeholder="MBBS, MD (Cardiology)" /></label>
    <label className="field">Medical registration number<input name="registrationNumber" defaultValue={doctor?.registrationNumber ?? ""} required maxLength={50} /></label>
    <label className="field">Registered with (medical council)<input name="medicalCouncil" defaultValue={doctor?.medicalCouncil ?? ""} required maxLength={150} placeholder="Maharashtra Medical Council" /></label>
  </>;
  const listingFields = (doctor?: Doctor) => <>
    <label className="field">Specialty<select name="specialtyId" defaultValue={doctor?.specialty?.id ?? ""} required><option value="" disabled>Choose a specialty</option>{specialties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    <label className="field">Consultation fee in ₹ (optional)<input name="consultationFee" inputMode="decimal" pattern="\d{1,7}(\.\d{1,2})?" title="Numbers only, for example 800" defaultValue={doctor?.consultationFee ?? ""} /></label>
    <label className="field full-span">Languages, separated by commas (optional)<input name="languages" defaultValue={doctor?.languages.join(", ") ?? ""} placeholder="English, Hindi" /></label>
    <label className="field full-span">About the doctor (optional)<textarea name="biography" rows={3} maxLength={1000} defaultValue={doctor?.biography ?? ""} /></label>
  </>;
  const registryDetails = (doctor: RegistryDoctor | Doctor) => <div className="notice-card"><span className="notice-icon">✓</span><div><strong>{doctor.name}</strong><p>{doctor.qualifications ?? "Qualifications not given"} · Reg. {doctor.registrationNumber} · {doctor.medicalCouncil}</p><p>From the government registry. These details can only be changed there.</p></div></div>;

  if (!doctors) return <>{notes}{busy && <div className="notice-card" role="status"><span className="notice-icon">…</span><div><strong>Loading</strong><p>Fetching your doctors.</p></div></div>}</>;
  const doctor = "id" in view ? doctors.find((item) => item.id === view.id) : undefined;

  if (view.kind === "add") {
    return <>{back}{notes}
      <div className="form-card">
        <h2>Add a doctor</h2>
        <div role="group" aria-label="How to add the doctor">
          <button type="button" className={`button ${byHand ? "primary" : "secondary"}`} aria-pressed={byHand} onClick={() => { setByHand(true); setFound(null); setError(""); }}>Enter details</button>{" "}
          <button type="button" className={`button ${byHand ? "secondary" : "primary"}`} aria-pressed={!byHand} onClick={() => { setByHand(false); setError(""); }}>Government registry</button>
        </div>
        {!byHand && !registryConnected && <p className="muted">The government registry is not connected yet. For now, choose “Enter details”.</p>}
        {!byHand && registryConnected && !found && <form onSubmit={(event) => {
          event.preventDefault();
          const hprId = String(new FormData(event.currentTarget).get("hprId")).trim();
          void act(async () => { setFound(await api.provider.lookupDoctor<RegistryDoctor>(hprId)); });
        }}>
          <label className="field">Healthcare Professional ID (HPR ID)<input name="hprId" required placeholder="name@hpr.abdm" /></label>
          <button className="button primary" type="submit" disabled={busy}>Find doctor</button>
        </form>}
        {(byHand || found) && <form onSubmit={add}>
          {found && registryDetails(found)}
          <div className="form-grid">{!found && identityFields()}{listingFields()}</div>
          <button className="button primary" type="submit" disabled={busy}>Add doctor</button>
        </form>}
      </div></>;
  }

  if (view.kind === "edit" && doctor) {
    return <>{back}{notes}
      <form className="form-card" onSubmit={(event) => save(event, doctor)}>
        <h2>Edit {doctor.name}</h2>
        {doctor.source === "government_registry" ? registryDetails(doctor) : <p className="muted">Changing the name, qualifications or registration sends the doctor back to VitalsGo for approval.</p>}
        <div className="form-grid">{doctor.source === "hospital" && identityFields(doctor)}{listingFields(doctor)}</div>
        <button className="button primary" type="submit" disabled={busy}>Save</button>
      </form>
      {doctor.source === "hospital" && registryConnected && <form className="form-card" onSubmit={(event) => {
        event.preventDefault();
        const hprId = String(new FormData(event.currentTarget).get("hprId")).trim();
        void act(async () => { await api.provider.linkDoctorRegistry(doctor.id, hprId); await load(); return "Linked to the government registry."; });
      }}>
        <h2>Confirm with the government registry</h2>
        <label className="field">HPR ID<input name="hprId" required placeholder="name@hpr.abdm" /></label>
        <button className="button secondary" type="submit" disabled={busy}>Check and link</button>
      </form>}</>;
  }

  if (view.kind === "times" && doctor) {
    const free = slots?.filter((slot) => slot.status === "available") ?? [];
    return <>{back}{notes}
      <form className="form-card" onSubmit={(event) => addTimes(event, doctor)}>
        <h2>Add appointment times for {doctor.name}</h2>
        <div className="form-grid">
          <label className="field">First day<input name="from" type="date" required min={indiaDate(0)} defaultValue={indiaDate(1)} /></label>
          <label className="field">Last day (up to 60 days)<input name="to" type="date" required min={indiaDate(0)} defaultValue={indiaDate(28)} /></label>
          <label className="field">From<input name="startTime" type="time" required defaultValue="09:00" /></label>
          <label className="field">Until<input name="endTime" type="time" required defaultValue="13:00" /></label>
          <label className="field">Length of each appointment<select name="slotMinutes" defaultValue="30">{[10, 15, 20, 30, 45, 60].map((value) => <option key={value} value={value}>{value} minutes</option>)}</select></label>
        </div>
        <fieldset className="weekday-picker"><legend>Days</legend>{WEEKDAYS.map((name, index) => <label key={name}><input type="checkbox" name="weekday" value={index} defaultChecked={index >= 1 && index <= 5} /> {name}</label>)}</fieldset>
        <p className="muted">All times are Indian time. For a lunch break, add the morning and afternoon separately.</p>
        <button className="button primary" type="submit" disabled={busy}>Add times</button>
      </form>
      <div className="content-card">
        <div className="section-heading"><div><h2>Times on one day</h2><p>Select a free time to remove it. Booked times stay until you answer the appointment.</p></div>
          {free.length > 0 && <button className="text-button" disabled={busy} onClick={() => { if (window.confirm(`Remove all ${free.length} free times on this day?`)) void removeTimes(doctor, free.map((slot) => slot.id)); }}>Remove all free times</button>}
        </div>
        <label className="field">Date<input type="date" value={date} onChange={(event) => { if (!event.target.value) return; const day = event.target.value; setDate(day); void act(() => loadSlots(doctor.id, day)); }} /></label>
        {slots?.length === 0 && <div className="empty-state"><strong>No times on this day</strong><span>Add times above.</span></div>}
        <div className="time-grid">{slots?.map((slot) => <button key={slot.id} type="button" className="button secondary" disabled={busy || slot.status === "booked"} aria-label={`${indiaTime(slot.startsAt)}, ${slot.status === "booked" ? "booked" : "remove"}`} onClick={() => void removeTimes(doctor, [slot.id])}>{indiaTime(slot.startsAt)}–{indiaTime(slot.endsAt)} {slot.status === "booked" ? "· booked" : "✕"}</button>)}</div>
      </div></>;
  }

  return <>{notes}
    <button className="button primary" onClick={() => show({ kind: "add" })}>Add a doctor</button>
    {doctors.length === 0 && <div className="content-card"><div className="empty-state"><span className="empty-icon">✚</span><strong>No doctors yet</strong><span>Add your first doctor, then add their appointment times.</span></div></div>}
    <div className="doctor-grid">{doctors.map((item) => <div className="doctor-card" key={item.id}>
      <span className={`status-badge ${item.status.toLowerCase()}`}>{STATUS_TEXT[item.status]}{item.isListed ? "" : " · hidden"}</span>
      <h2>{item.name}</h2>
      <p className="specialty">{item.specialty?.name ?? "Specialty not listed"}</p>
      <p>{item.qualifications ?? "Qualifications not listed"}</p>
      <p className="muted">{item.registrationNumber ? `Reg. ${item.registrationNumber} · ${item.medicalCouncil}` : "No registration number yet"} · {item.source === "government_registry" ? "Government registry" : "Entered by hospital"}</p>
      <button className="text-button" onClick={() => openTimes(item.id)}>Appointment times</button>
      <button className="text-button" onClick={() => show({ kind: "edit", id: item.id })}>Edit</button>
      <button className="text-button" disabled={busy} onClick={() => void act(async () => { await api.provider.updateDoctor(item.id, { isListed: !item.isListed }); await load(); return item.isListed ? "Hidden from travelers. Existing appointments are not affected." : "Shown to travelers again once approved."; })}>{item.isListed ? "Hide" : "Show"}</button>
    </div>)}</div></>;
}
