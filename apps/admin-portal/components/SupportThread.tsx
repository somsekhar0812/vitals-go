import { useState, type FormEvent } from "react";
import { ApiClientError, type createApiClient } from "@vitalsgo/api-client";

type Message = { body: string; createdAt: string; isStaffReply: boolean };

/** One support conversation: the latest message, and on request all of it with a reply box. */
export function SupportThread({ api, ticketId, latest, closed, onReplied }: {
  api: ReturnType<typeof createApiClient>; ticketId: string; latest: string; closed: boolean; onReplied: () => void;
}) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (work: () => Promise<{ messages: Message[] }>) => {
    setBusy(true);
    setError("");
    try {
      setMessages((await work()).messages);
      return true;
    } catch (reason) {
      setError(reason instanceof ApiClientError ? reason.message : "VitalsGo could not be reached. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };
  const reply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!await run(() => api.admin.replyToTicket(ticketId, String(new FormData(form).get("message"))))) return;
    form.reset();
    onReplied();
  };

  return <div style={{ marginBottom: 14 }}>
    {error && <p role="alert">{error}</p>}
    {messages === null
      ? <><p style={{ whiteSpace: "pre-wrap" }}>{latest}</p><button type="button" disabled={busy} onClick={() => void run(() => api.admin.supportTicket(ticketId))}>{busy ? "Opening…" : "Open and reply"}</button></>
      : <>
        <ul style={{ listStyle: "none", padding: 0 }}>{messages.map((message, index) => <li key={index} style={{ margin: "8px 0", padding: 12, borderRadius: 10, background: message.isStaffReply ? "var(--vg-teal-tint)" : "var(--vg-tint)" }}>
          <small>{message.isStaffReply ? "VitalsGo support" : "Traveler"} · {new Date(message.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</small>
          <p style={{ margin: "4px 0 0", whiteSpace: "pre-wrap" }}>{message.body}</p>
        </li>)}</ul>
        {closed ? <p>This request is closed. Change its status to reply.</p> : <form onSubmit={reply}>
          <label style={{ display: "grid", gap: 6, marginBottom: 10 }}>Your reply<textarea name="message" rows={4} required maxLength={5000} /></label>
          <button type="submit" disabled={busy}>{busy ? "Sending…" : "Send reply"}</button>
        </form>}
      </>}
  </div>;
}
