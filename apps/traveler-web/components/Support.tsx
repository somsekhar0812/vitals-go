import { useEffect, useState, type FormEvent } from "react";
import { errorText, formatDateTime, type Api } from "@/lib/format";
import { Button, Icon } from "./ui";

interface Ticket { id: string; subject: string; status: string; latestMessage: string; updatedAt: string }
interface Thread { id: string; subject: string; status: string; messages: { body: string; createdAt: string; isStaffReply: boolean }[] }

const STATUS: Record<string, string> = {
  OPEN: "Waiting for VitalsGo",
  IN_PROGRESS: "VitalsGo is working on it",
  WAITING: "Answered",
  RESOLVED: "Solved",
  CLOSED: "Closed",
};

export function SupportRequests({ api, onOpen }: { api: Api; onOpen: (id: string) => void }) {
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [error, setError] = useState("");
  const load = () => {
    setError("");
    api.supportTickets.listMine<{ items: Ticket[] }>().then(page => setTickets(page.items)).catch((reason: unknown) => setError(errorText(reason, "Your support requests could not be loaded.")));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, []);
  if (error) return <><p className="status status-error" role="alert">{error}</p><Button variant="secondary" onClick={load}>Try again</Button></>;
  if (!tickets) return <p className="status status-loading" role="status">Loading your requests…</p>;
  if (tickets.length === 0) return null;
  return <><div className="section-heading"><h2>Your support requests</h2></div>
    {tickets.map(ticket => <button className="wide-row" key={ticket.id} onClick={() => onOpen(ticket.id)}><span><b>{ticket.subject}</b><small>{STATUS[ticket.status] ?? ticket.status} · {formatDateTime(ticket.updatedAt)}</small></span><Icon name="arrow" size={17} /></button>)}
  </>;
}

export function SupportConversation({ api, ticketId }: { api: Api; ticketId: string }) {
  const [thread, setThread] = useState<Thread | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (work: () => Promise<Thread>) => {
    setBusy(true);
    setError("");
    try {
      setThread(await work());
      return true;
    } catch (reason) {
      setError(errorText(reason, "VitalsGo could not be reached. Please try again."));
      return false;
    } finally {
      setBusy(false);
    }
  };
  const load = () => run(() => api.supportTickets.get<Thread>(ticketId));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, [ticketId]);
  const reply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (await run(() => api.supportTickets.reply<Thread>(ticketId, String(new FormData(form).get("message"))))) form.reset();
  };
  return <>
    {error && <p className="status status-error" role="alert">{error}</p>}
    {!thread && busy && <p className="status status-loading" role="status">Loading the conversation…</p>}
    {thread && <>
      <p className="muted">{thread.subject} · {STATUS[thread.status] ?? thread.status}</p>
      <ul className="conversation">{thread.messages.map((message, index) => <li key={index} className={message.isStaffReply ? "from-support" : ""}><small>{message.isStaffReply ? "VitalsGo support" : "You"} · {formatDateTime(message.createdAt)}</small><p>{message.body}</p></li>)}</ul>
      {thread.status === "CLOSED" ? <div className="notice-strip">This request is closed. Send a new one if you still need help.</div> : <form className="stack-form" onSubmit={reply}>
        <label className="field"><span>Your reply</span><textarea name="message" rows={4} required maxLength={5000} placeholder="Please leave out passwords and medical details." /></label>
        <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send reply"}</Button>
      </form>}
    </>}
    <Button variant="text" disabled={busy} onClick={() => void load()}>Check for new replies</Button>
  </>;
}
