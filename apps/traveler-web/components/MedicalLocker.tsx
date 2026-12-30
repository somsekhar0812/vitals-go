import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { errorText, formatDateTime, formatFileSize, type Api } from "@/lib/format";
import { Button, Icon } from "./ui";

interface Doc { id: string; title: string; category: string; sizeBytes: number; uploadedAt: string }
interface Grant {
  id: string;
  hospital: { id: string; name: string; city: string } | null;
  purpose: string;
  status: string;
  createdAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
  documents: { id: string; title: string }[];
}
interface Access { action: string; documentTitle: string | null; at: string }

const CATEGORIES: Record<string, string> = {
  "lab-report": "Lab report",
  prescription: "Prescription",
  imaging: "Scan / imaging",
  "visit-summary": "Discharge or visit summary",
  insurance: "Insurance",
  other: "Other",
};
const MAX_BYTES = 10 * 1024 * 1024;

export function MedicalLocker({ api, onFindCare, onPrivacy }: { api: Api; onFindCare: () => void; onPrivacy: () => void }) {
  const [docs, setDocs] = useState<Doc[] | null>(null);
  const [grants, setGrants] = useState<Grant[]>([]);
  const [recipients, setRecipients] = useState<{ id: string; name: string; city: string }[] | null>(null);
  const [accessLogs, setAccessLogs] = useState<Record<string, Access[]>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement | null>(null);

  const refresh = async () => {
    const [documents, consents] = await Promise.all([
      api.medicalDocuments.list<Doc>({ limit: 100 }),
      api.consents.list<Grant>({ limit: 100 }),
    ]);
    setDocs(documents.items);
    setGrants(consents.items);
  };
  /** Runs one action at a time and shows its result. */
  const act = async (label: string, work: () => Promise<string | void>, fallback: string) => {
    if (busy) return;
    setBusy(label);
    setMessage("");
    setError("");
    try {
      setMessage((await work()) ?? "");
    } catch (reason) {
      setError(errorText(reason, fallback));
    } finally {
      setBusy("");
    }
  };
  const load = () => act("Loading your documents…", refresh, "Your documents could not be loaded. Please try again.");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, []);

  const upload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_BYTES) { setMessage(""); setError("The file must be 10 MB or smaller."); return; }
    void act("Uploading…", async () => {
      const form = new FormData();
      form.set("title", file.name.slice(0, 150));
      form.set("category", "other");
      form.set("file", file);
      const saved = await api.medicalDocuments.upload<Doc>(form);
      await refresh();
      setSelectedId(saved.id);
      return "Document added. Choose a category so it's easy to find.";
    }, "The file could not be uploaded. Please try again.");
  };
  const open = (doc: Doc) => act("Preparing your download…", async () => {
    const { url } = await api.medicalDocuments.requestDownloadUrl<{ url: string }>(doc.id);
    window.location.assign(url);
  }, "The file could not be opened. Please try again.");
  const setCategory = (doc: Doc, category: string) => act("Saving…", async () => {
    await api.medicalDocuments.update(doc.id, { category });
    await refresh();
    return "Category saved.";
  }, "The category could not be saved.");
  const remove = (doc: Doc) => {
    if (!window.confirm(`Delete "${doc.title}"? The file will be permanently removed.`)) return;
    void act("Deleting…", async () => {
      await api.medicalDocuments.remove(doc.id);
      setSelectedId(null);
      await refresh();
      return "Document deleted.";
    }, "The document could not be deleted. Please try again.");
  };
  const startSharing = () => act("Loading hospitals…", async () => {
    setRecipients((await api.consents.recipients<{ items: { id: string; name: string; city: string }[] }>()).items);
    setSharing(true);
  }, "Your hospitals could not be loaded.");
  const share = (event: FormEvent<HTMLFormElement>, doc: Doc) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    void act("Sharing…", async () => {
      await api.consents.grant({
        hospitalId: values.get("hospitalId"),
        documentIds: [doc.id],
        purpose: values.get("purpose"),
        durationHours: Number(values.get("durationHours")),
      });
      setSharing(false);
      await refresh();
      return "Shared. You can stop sharing at any time.";
    }, "The document could not be shared.");
  };
  const revoke = (grant: Grant) => act("Stopping…", async () => {
    await api.consents.revoke(grant.id);
    await refresh();
    return "Sharing stopped. The hospital may still have copies it already downloaded.";
  }, "Sharing could not be stopped. Please try again.");
  const showAccess = (grant: Grant) => act("Loading…", async () => {
    const page = await api.consents.accessLog<Access>(grant.id, { limit: 50 });
    setAccessLogs(current => ({ ...current, [grant.id]: page.items }));
  }, "The access history could not be loaded.");

  const notes = <>
    {busy && <p className="status status-loading" role="status">{busy}</p>}
    {message && <p className="status status-success" role="status">{message}</p>}
    {error && <p className="status status-error" role="alert">{error}</p>}
  </>;
  const doc = docs?.find(item => item.id === selectedId);
  const goTo = (id: string | null) => { setSelectedId(id); setSharing(false); setMessage(""); setError(""); };

  if (doc && sharing) {
    return <><button className="back-link" onClick={() => setSharing(false)}><Icon name="back" size={16} /> {doc.title}</button>
      <div className="page-heading"><div><h1>Share with a hospital</h1><p>Only this document is shared, and only until the date you choose.</p></div></div>
      {notes}
      {recipients?.length === 0
        ? <div className="empty-state"><h3>No hospital to share with yet</h3><p>You can share with a hospital after you request an appointment there.</p><Button onClick={onFindCare}>Find care</Button></div>
        : <form className="stack-form" onSubmit={event => share(event, doc)}>
          <label className="field"><span>Hospital</span><select name="hospitalId" required defaultValue=""><option value="" disabled>Choose a hospital</option>{recipients?.map(item => <option key={item.id} value={item.id}>{item.name}, {item.city}</option>)}</select></label>
          <label className="field"><span>Why are you sharing it?</span><select name="purpose" required defaultValue=""><option value="" disabled>Choose a reason</option><option>Appointment preparation</option><option>Care coordination</option><option>Second opinion</option></select></label>
          <label className="field"><span>Stop sharing after</span><select name="durationHours" defaultValue="168"><option value="24">24 hours</option><option value="168">7 days</option><option value="720">30 days</option></select></label>
          <label className="checkbox-line"><input type="checkbox" required /> I agree that clinical staff and managers at this hospital can see and download this document.</label>
          <Button type="submit" disabled={Boolean(busy)}>Share document</Button>
          <p className="fine-print">Stopping later prevents new access. It cannot delete copies the hospital already downloaded.</p>
        </form>}
    </>;
  }

  if (doc) {
    const shared = grants.filter(grant => grant.documents.some(item => item.id === doc.id));
    return <div className="locker-detail"><button className="back-link" onClick={() => goTo(null)}><Icon name="back" size={16} /> Medical Locker</button>
      <div className="page-heading"><div><h1>{doc.title}</h1><p>{formatFileSize(doc.sizeBytes)} · added {formatDateTime(doc.uploadedAt)}</p></div></div>
      {notes}
      <div className="locker-actions"><Button onClick={() => void open(doc)} disabled={Boolean(busy)}>Download</Button></div>
      <label className="field"><span>Category</span><select value={doc.category} disabled={Boolean(busy)} onChange={event => void setCategory(doc, event.target.value)}>{Object.entries(CATEGORIES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <div className="section-heading"><h2>Sharing</h2></div>
      {shared.length === 0 && <div className="info-card"><span className="row-icon teal"><Icon name="lock" /></span><div><b>Only you can see this</b><p>It has not been shared with any hospital.</p></div></div>}
      {shared.map(grant => <div className="info-card" key={grant.id}><span className={`row-icon ${grant.status === "active" ? "teal" : "lilac"}`}><Icon name="shield" /></span><div style={{ flex: 1 }}>
        <b>{grant.hospital?.name ?? "Hospital staff"}</b>
        <p>{grant.purpose} · {grant.status === "active" ? `shared until ${grant.expiresAt ? formatDateTime(grant.expiresAt) : "you stop it"}` : grant.status === "revoked" ? `stopped ${formatDateTime(grant.revokedAt!)}` : `ended ${formatDateTime(grant.expiresAt!)}`}</p>
        {accessLogs[grant.id]
          ? accessLogs[grant.id].length === 0 ? <p>The hospital has not looked at it yet.</p> : <ul>{accessLogs[grant.id].map((entry, index) => <li key={index}>{entry.action === "downloaded" ? `Downloaded ${entry.documentTitle ?? "a document"}` : "Viewed the list of shared documents"} · {formatDateTime(entry.at)}</li>)}</ul>
          : <button className="inline-link" onClick={() => void showAccess(grant)}>See when it was viewed</button>}
      </div>{grant.status === "active" && <Button variant="danger" disabled={Boolean(busy)} onClick={() => void revoke(grant)}>Stop</Button>}</div>)}
      <div className="locker-actions"><Button variant="secondary" disabled={Boolean(busy)} onClick={() => void startSharing()}>Share with a hospital <Icon name="arrow" size={18} /></Button>
      <button className="inline-link danger-link" disabled={Boolean(busy)} onClick={() => remove(doc)}>Delete document</button></div>
    </div>;
  }

  return <><div className="page-heading"><div><h1>Medical Locker</h1><p>Your health documents, together and in your control.</p></div></div>
    <div className="locker-banner"><span className="locker-shield"><Icon name="lock" size={24} /></span><div><b>Private by default</b><p>Only you can open your documents, unless you choose to share one with a hospital.</p></div><button className="inline-link" onClick={onPrivacy}>Learn more</button></div>
    <div className="section-heading"><div><span className="eyebrow">YOUR DOCUMENTS</span><h2>Records {docs && <span className="count-badge">{docs.length}</span>}</h2></div><button className="upload-button" disabled={Boolean(busy)} onClick={() => fileInput.current?.click()}><Icon name="plus" size={17} /> Add document</button></div>
    <input ref={fileInput} type="file" hidden accept="application/pdf,image/jpeg,image/png" onChange={upload} aria-hidden="true" />
    {notes}
    {!docs && error && <Button variant="secondary" onClick={() => void load()}>Try again</Button>}
    {docs?.length === 0 && <div className="empty-state"><span className="empty-icon"><Icon name="file" size={24} /></span><h3>No documents yet</h3><p>Add a PDF, JPG or PNG of up to 10 MB.</p></div>}
    <div className="document-list">{docs?.map(item => { const active = grants.filter(grant => grant.status === "active" && grant.documents.some(shared => shared.id === item.id)).length; return <button className="document-row" key={item.id} onClick={() => goTo(item.id)}><span className="doc-icon teal"><Icon name="file" /></span><span className="document-info"><b>{item.title}</b><small>{CATEGORIES[item.category] ?? "Other"} · {formatFileSize(item.sizeBytes)}{active > 0 ? " · shared" : ""}</small></span><Icon name="arrow" size={16} /></button>; })}</div>
    <p className="fine-print">VitalsGo is still being tested. Please do not add real medical records yet.</p>
  </>;
}
