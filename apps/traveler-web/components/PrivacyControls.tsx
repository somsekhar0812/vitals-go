import { useEffect, useState } from "react";
import { errorText, type Api } from "@/lib/format";
import { Button, Icon } from "./ui";

export function PrivacyControls({ api, onLocker, onNotifications, onHealthCard, onDelete }: {
  api: Api; onLocker: () => void; onNotifications: () => void; onHealthCard: () => void; onDelete: () => void;
}) {
  const [active, setActive] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const count = async () => setActive((await api.consents.list<{ status: string }>({ limit: 100 })).items.filter(item => item.status === "active").length);
  const run = async (work: () => Promise<string>) => {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      setMessage(await work());
    } catch (reason) {
      setError(errorText(reason, "VitalsGo could not be reached. Please try again."));
    } finally {
      setBusy(false);
    }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void run(async () => { await count(); return ""; }); }, []);

  const stopAll = () => {
    if (!window.confirm("Stop sharing every document with every hospital?")) return;
    void run(async () => { await api.consents.revokeAll(); await count(); return "All sharing has stopped."; });
  };
  const download = () => run(async () => {
    const copy = await api.me.exportData<unknown>();
    const url = URL.createObjectURL(new Blob([JSON.stringify(copy, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "my-vitalsgo-data.json";
    link.click();
    URL.revokeObjectURL(url);
    return "Your data was downloaded. It is private, so keep the file somewhere safe.";
  });

  return <>
    {error && <p className="status status-error" role="alert">{error}</p>}
    {message && <p className="status status-success" role="status">{message}</p>}
    <div className="info-card"><div style={{ flex: 1 }}><h3>Who can open your documents</h3><p>{active === null ? "Checking…" : active === 0 ? "No hospital can open your documents right now." : `You are sharing with hospitals ${active} time${active === 1 ? "" : "s"} right now.`}</p>
      <Button variant="secondary" onClick={onLocker}>See sharing and who opened what</Button>{Boolean(active) && <Button variant="danger" disabled={busy} onClick={stopAll}>Stop all sharing</Button>}</div></div>
    <div className="info-card"><div style={{ flex: 1 }}><h3>Your data</h3><p>Get a copy of your profile, appointments, sharing history, support messages and reviews. Download your medical files from Medical Locker.</p><Button variant="secondary" disabled={busy} onClick={() => void download()}>Download my data</Button></div></div>
    <button className="wide-row" onClick={onNotifications}><span><b>Emails and notifications</b><small>Choose what we send you</small></span><Icon name="arrow" size={17} /></button>
    <button className="wide-row" onClick={onHealthCard}><span><b>Health card QR code</b><small>See if it is active, or stop it</small></span><Icon name="arrow" size={17} /></button>
    <button className="wide-row" onClick={onDelete}><span><b>Delete your account</b><small>Removes your files and personal details</small></span><Icon name="arrow" size={17} /></button>
  </>;
}
