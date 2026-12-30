import { useState, type FormEvent } from "react";
import { errorText, type Api } from "@/lib/format";
import { Button, Field, Icon, StatusNote, type FormStatus } from "./ui";

const OFFLINE = "VitalsGo could not be reached. Please try again.";

export interface EmailLinkRequest {
  kind: "verify-email" | "reset-password";
  token: string;
}

function useRequest() {
  const [status, setStatus] = useState<FormStatus>("idle");
  const [error, setError] = useState("");
  const run = async (work: () => Promise<unknown>): Promise<boolean> => {
    setStatus("loading");
    setError("");
    try {
      await work();
      setStatus("success");
      return true;
    } catch (reason) {
      setError(errorText(reason, OFFLINE));
      setStatus("error");
      return false;
    }
  };
  const fail = (message: string) => { setError(message); setStatus("error"); };
  return { status, error, run, fail };
}

function useSendVerification(api: Api) {
  const request = useRequest();
  const send = () => request.run(async () => {
    const result = await api.auth.requestEmailVerification<{ status: string }>();
    if (result.status === "not_sent") throw new Error("not sent");
  });
  return { ...request, error: request.error === OFFLINE ? "The email could not be sent. Please try again later." : request.error, send };
}

export function VerifyEmailBanner({ api, email }: { api: Api; email: string }) {
  const { status, error, send } = useSendVerification(api);
  return <div className="info-card"><span className="row-icon peach"><Icon name="bell" /></span><div style={{ flex: 1 }}><b>Confirm your email</b><p>Confirm {email} to get appointment updates by email.</p><StatusNote status={status} success="Link sent. Check your inbox and spam folder." error={error} />{status !== "success" && <button className="inline-link" disabled={status === "loading"} onClick={() => void send()}>Send me a link</button>}</div></div>;
}

export function AccountSecurity({ api, email, emailVerified }: { api: Api; email: string; emailVerified: boolean }) {
  const verification = useSendVerification(api);
  const change = useRequest();
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const newPassword = String(values.get("newPassword"));
    if (newPassword !== values.get("repeatPassword")) { change.fail("The two new passwords do not match."); return; }
    if (await change.run(() => api.auth.changePassword({ currentPassword: String(values.get("currentPassword")), newPassword }))) form.reset();
  };
  return <>
    <div className="info-card"><span className={`row-icon ${emailVerified ? "teal" : "peach"}`}><Icon name={emailVerified ? "check" : "bell"} /></span><div style={{ flex: 1 }}><b>{email}</b><p>{emailVerified ? "Your email is confirmed." : "Your email is not confirmed yet."}</p>{!emailVerified && <><StatusNote status={verification.status} success="Link sent. Check your inbox and spam folder." error={verification.error} />{verification.status !== "success" && <button className="inline-link" disabled={verification.status === "loading"} onClick={() => void verification.send()}>Send me a link</button>}</>}</div></div>
    <div className="section-heading"><h2>Change password</h2></div>
    <form className="stack-form" onSubmit={submit}>
      <Field label="Current password" name="currentPassword" type="password" required minLength={12} autoComplete="current-password" />
      <Field label="New password" name="newPassword" type="password" placeholder="At least 12 characters" required minLength={12} autoComplete="new-password" />
      <Field label="Repeat new password" name="repeatPassword" type="password" required minLength={12} autoComplete="new-password" />
      <StatusNote status={change.status} success="Password changed. Your other devices were signed out." error={change.error} />
      <Button type="submit" disabled={change.status === "loading"}>Change password</Button>
    </form>
  </>;
}

export function ForgotPassword({ api, onSignIn }: { api: Api; onSignIn: () => void }) {
  const { status, error, run } = useRequest();
  return <form className="stack-form" onSubmit={event => {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    void run(() => api.auth.forgotPassword({ email }));
  }}>
    <Field label="Email address" name="email" type="email" placeholder="you@example.com" required autoComplete="email" />
    <StatusNote status={status} success="If an account exists for that email, a link is on its way. It works for 30 minutes." error={error} />
    <Button type="submit" disabled={status === "loading"}>Email me a link</Button>
    <button type="button" className="inline-link center-link" onClick={onSignIn}>Back to sign in</button>
  </form>;
}

/** Shown when someone opens a link from an email. */
export function EmailLink({ api, link, onDone }: { api: Api; link: EmailLinkRequest; onDone: () => void }) {
  const { status, error, run, fail } = useRequest();
  if (link.kind === "verify-email") {
    return <div className="stack-form"><h1>Confirm your email</h1><p>This lets VitalsGo email you about your appointments.</p><StatusNote status={status} success="Your email is confirmed." error={error} />{status === "success" ? <Button onClick={onDone}>Continue</Button> : <Button disabled={status === "loading"} onClick={() => void run(() => api.auth.verifyEmail({ token: link.token }))}>Confirm my email</Button>}</div>;
  }
  return <form className="stack-form" onSubmit={event => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const password = String(values.get("newPassword"));
    if (password !== values.get("repeatPassword")) { fail("The two passwords do not match."); return; }
    void run(() => api.auth.resetPassword({ token: link.token, password }));
  }}>
    <h1>Choose a new password</h1>
    {status !== "success" && <><Field label="New password" name="newPassword" type="password" placeholder="At least 12 characters" required minLength={12} autoComplete="new-password" /><Field label="Repeat new password" name="repeatPassword" type="password" required minLength={12} autoComplete="new-password" /></>}
    <StatusNote status={status} success="Your password was changed and all devices were signed out." error={error} />
    {status === "success" ? <Button onClick={onDone}>Sign in</Button> : <Button type="submit" disabled={status === "loading"}>Save new password</Button>}
  </form>;
}

export function DeleteAccount({ api, onCancel, onDeleted, onHome }: { api: Api; onCancel: () => void; onDeleted: () => void; onHome: () => void }) {
  const { status, error, run } = useRequest();
  if (status === "success") return <div className="stack-form"><StatusNote status={status} success="Your account was deleted." /><Button onClick={onHome}>Go to home</Button></div>;
  return <form className="stack-form" onSubmit={event => {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    void run(async () => { await api.me.delete({ password }); onDeleted(); });
  }}>
    <p>Your medical files, personal details, notifications and sharing will be deleted. Upcoming appointments will be cancelled.</p>
    <p>Hospitals keep the date and doctor of past appointments, and any files they already downloaded.</p>
    <Field label="Your password" name="password" type="password" required minLength={12} autoComplete="current-password" />
    <label className="checkbox-line"><input type="checkbox" required /> I understand that this cannot be undone.</label>
    <StatusNote status={status} success="" error={error} />
    <Button variant="danger" type="submit" disabled={status === "loading"}>{status === "loading" ? "Deleting…" : "Delete my account"}</Button>
    <Button variant="secondary" onClick={onCancel}>Keep my account</Button>
  </form>;
}
