import { useEffect, useState } from "react";
import { errorText, formatDateTime, type Api } from "@/lib/format";
import { Button, Icon } from "./ui";

interface Item {
  id: string;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export function Notifications({ api, emailVerified, onRead }: { api: Api; emailVerified: boolean; onRead: () => void }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [emails, setEmails] = useState<boolean | null>(null);
  const [error, setError] = useState("");

  const load = async () => {
    setError("");
    try {
      const [page, preferences] = await Promise.all([
        api.notifications.list<Item>({ limit: 50 }),
        api.notifications.preferences<{ appointmentEmails: boolean }>(),
      ]);
      setItems(page.items);
      setEmails(preferences.appointmentEmails);
      if (page.items.some(item => !item.readAt)) await api.notifications.markAllRead();
      onRead();
    } catch (reason) {
      setError(errorText(reason, "Your notifications could not be loaded."));
    }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, []);

  const toggle = async (next: boolean) => {
    setEmails(next);
    setError("");
    try {
      await api.notifications.updatePreferences({ appointmentEmails: next });
    } catch (reason) {
      setEmails(!next);
      setError(errorText(reason, "Your choice could not be saved."));
    }
  };

  return <>
    {error && <><p className="status status-error" role="alert">{error}</p><Button variant="secondary" onClick={() => void load()}>Try again</Button></>}
    {emails !== null && <div className="toggle-list"><label className="toggle-row"><span><b>Appointment emails</b><small>{emailVerified ? "Sent when an appointment is confirmed, moved or cancelled" : "Confirm your email in Security to start getting these"}</small></span><input type="checkbox" checked={emails} aria-label="Appointment emails" onChange={event => void toggle(event.target.checked)} /></label></div>}
    {!items && !error && <p className="status status-loading" role="status">Loading notifications…</p>}
    {items && <div className="notification-list">
      {items.length === 0
        ? <div className="empty-state"><span className="empty-icon"><Icon name="bell" size={24} /></span><h3>No notifications yet</h3><p>Updates about your appointments will appear here.</p></div>
        : items.map(item => <article className="notification-card" key={item.id}><span className="row-icon teal"><Icon name="calendar" /></span><div>{!item.readAt && <span className="eyebrow">NEW</span>}<b>{item.title}</b><p>{item.body}</p><small>{formatDateTime(item.createdAt)}</small></div></article>)}
    </div>}
  </>;
}
