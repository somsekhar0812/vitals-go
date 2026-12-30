import { useEffect, useState } from "react";
import { QrCode, type QrDrawing } from "@vitalsgo/web-ui";
import { errorText, formatDateTime, type Api } from "@/lib/format";
import { Button, Icon } from "./ui";

const CHOICES = [
  { key: "emergencyContact", label: "Emergency contact" },
  { key: "dateOfBirth", label: "Date of birth" },
  { key: "language", label: "Preferred language" },
];
const LANGUAGES: Record<string, string> = { en: "English", hi: "Hindi", kn: "Kannada", ta: "Tamil" };
interface Status { active: boolean; viewCount: number; lastViewedAt: string | null; expiresAt: string | null }
interface Card {
  fullName: string;
  dateOfBirth?: string | null;
  language?: string;
  emergencyContact?: { name: string | null; phone: string | null };
  expiresAt: string;
}

/** The traveler's side: choose details, show the code, stop it. */
export function HealthCard({ api, onEditProfile }: { api: Api; onEditProfile: () => void }) {
  const [fields, setFields] = useState<string[]>(["emergencyContact"]);
  const [code, setCode] = useState<{ qr: QrDrawing; expiresAt: string } | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (reason) {
      setError(errorText(reason, "VitalsGo could not be reached. Please try again."));
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    const check = () => api.healthCard.status<Status>().then(next => { setStatus(next); if (!next.active) setCode(null); }).catch(() => undefined);
    void check();
    const timer = window.setInterval(check, 15_000);
    return () => window.clearInterval(timer);
  }, [api]);

  return <div className="stack-form">
    {error && <p className="status status-error" role="alert">{error}</p>}
    {code ? <div className="info-card"><QrCode qr={code.qr} label="Your health card QR code" /><p>Ask the person helping you to scan this with their phone camera. It works until {formatDateTime(code.expiresAt)}.</p></div>
      : <fieldset className="rating-field"><legend>Your name is always shown. What else?</legend>
        {CHOICES.map(choice => <label className="checkbox-line" key={choice.key}><input type="checkbox" checked={fields.includes(choice.key)} onChange={event => setFields(event.target.checked ? [...fields, choice.key] : fields.filter(key => key !== choice.key))} /> {choice.label}</label>)}
      </fieldset>}
    {status?.active && <p role="status">{status.viewCount === 0 ? "Not opened yet." : `Opened ${status.viewCount} time${status.viewCount === 1 ? "" : "s"}, last at ${formatDateTime(status.lastViewedAt!)}.`}</p>}
    {!code && <Button disabled={busy} onClick={() => void run(async () => { setCode(await api.healthCard.create(fields)); setStatus(await api.healthCard.status()); })}>{status?.active ? "Make a new code" : "Show my QR code"}</Button>}
    {status?.active && <Button variant="secondary" disabled={busy} onClick={() => void run(async () => { await api.healthCard.stop(); setCode(null); setStatus(await api.healthCard.status()); })}>Stop this code now</Button>}
    <Button variant="text" onClick={onEditProfile}>Change my details</Button>
    <p className="fine-print">Anyone who scans the code can see these details for 15 minutes. It never opens your medical documents. To share a document, use Medical Locker.</p>
  </div>;
}

/** What someone sees after scanning the code. */
export function HealthCardView({ api, token }: { api: Api; token: string }) {
  const [card, setCard] = useState<Card | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const open = async () => {
    setBusy(true);
    setError("");
    try {
      setCard(await api.healthCard.open<Card>(token));
    } catch (reason) {
      setError(errorText(reason, "VitalsGo could not be reached. Please try again."));
    } finally {
      setBusy(false);
    }
  };
  if (!card) return <div className="stack-form"><p>Someone is showing you their VitalsGo health card. They can see that it was opened.</p>{error && <p className="status status-error" role="alert">{error}</p>}<Button disabled={busy} onClick={() => void open()}>{busy ? "Opening…" : "Show health card"}</Button></div>;
  const contact = card.emergencyContact;
  return <>
    <div className="profile-card"><span className="profile-avatar"><Icon name="account" size={28} /></span><div><h2>{card.fullName}</h2>
      {card.dateOfBirth !== undefined && <p>Date of birth: {card.dateOfBirth ?? "Not added"}</p>}
      {card.language !== undefined && <p>Preferred language: {LANGUAGES[card.language] ?? card.language}</p>}
      {contact && <p>Emergency contact: {contact.name || contact.phone ? [contact.name, contact.phone].filter(Boolean).join(", ") : "Not added"}</p>}
    </div></div>
    {contact?.phone && <a className="wide-row" href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`}><span><b>Call the emergency contact</b><small>{contact.phone}</small></span><Icon name="arrow" /></a>}
    <p className="fine-print">Typed in by the person, and not checked by VitalsGo. Stops working at {formatDateTime(card.expiresAt)}. In an emergency in India, call 112.</p>
  </>;
}
