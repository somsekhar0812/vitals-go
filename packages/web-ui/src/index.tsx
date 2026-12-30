"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ApiClientError, type createApiClient } from "@vitalsgo/api-client";

type Api = ReturnType<typeof createApiClient>;
export interface QrDrawing { size: number; path: string }

/** True when the password was right and the server now wants a code. */
export function needsCode(error: unknown): boolean {
  return error instanceof ApiClientError && ["TWO_FACTOR_REQUIRED", "TWO_FACTOR_INCORRECT"].includes(error.code);
}

export function CodeField({ label = "6-digit code from your authenticator app", recovery = true }: { label?: string; recovery?: boolean }) {
  return <label className="vg-field">{label}
    <input name="code" required autoFocus maxLength={20} autoComplete="one-time-code" inputMode={recovery ? "text" : "numeric"} />
    {recovery && <small>Lost your phone? Enter one of your recovery codes instead.</small>}
  </label>;
}

export function QrCode({ qr, label }: { qr: QrDrawing; label: string }) {
  return <svg className="vg-qr" role="img" aria-label={label} viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges">
    <rect width={qr.size} height={qr.size} fill="#fff" /><path d={qr.path} fill="#000" />
  </svg>;
}

interface Status { available: boolean; enabled: boolean; recoveryCodesLeft: number }

/** Turning two-step sign-in on and off, shared by every VitalsGo website. */
export function TwoStepSettings({ api }: { api: Api }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [step, setStep] = useState<"idle" | "password" | "scan" | "off">("idle");
  const [setup, setSetup] = useState<{ secret: string; qr: QrDrawing } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const act = async (work: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (reason) {
      setError(reason instanceof ApiClientError ? reason.message : "VitalsGo could not be reached. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  const load = () => act(async () => setStatus(await api.twoFactor.status<Status>()));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, []);

  const submit = (work: (values: { password: string; code: string }) => Promise<void>) => (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void act(() => work({ password: String(form.get("password") ?? ""), code: String(form.get("code") ?? "").trim() }));
  };
  const cancel = () => { setStep("idle"); setSetup(null); setError(""); };
  const password = <label className="vg-field">Your password<input name="password" type="password" required minLength={12} maxLength={128} autoComplete="current-password" /></label>;
  const buttons = (label: string) => <div className="vg-actions"><button type="submit" disabled={busy}>{busy ? "Please wait…" : label}</button><button type="button" className="vg-plain" onClick={cancel}>Cancel</button></div>;

  return <section className="vg-panel">
    <h2>Two-step sign-in</h2>
    <p>After your password, you also enter a code from an app on your phone. Someone who learns your password still cannot get in.</p>
    {error && <p className="vg-error" role="alert">{error}</p>}
    {!status && !error && <p role="status">Loading…</p>}
    {!status && error && <button type="button" onClick={() => void load()}>Try again</button>}
    {codes && <div role="status">
      <h3>Two-step sign-in is on. Save these recovery codes now</h3>
      <p>Each code works once if you lose your phone. They will not be shown again. Keep them somewhere safe, not on this phone.</p>
      <ul className="vg-codes">{codes.map((code) => <li key={code}>{code}</li>)}</ul>
      <button type="button" onClick={() => { setCodes(null); void load(); }}>I have saved them</button>
    </div>}
    {status && !codes && step === "idle" && (status.enabled
      ? <><p><b>On.</b> {status.recoveryCodesLeft} recovery code{status.recoveryCodesLeft === 1 ? "" : "s"} left.{status.recoveryCodesLeft < 3 && " Turn it off and on again to get new ones."}</p><button type="button" className="vg-plain" onClick={() => setStep("off")}>Turn off</button></>
      : status.available
        ? <><p><b>Off.</b> You need an authenticator app, such as Google Authenticator or Microsoft Authenticator.</p><button type="button" onClick={() => setStep("password")}>Turn on</button></>
        : <p>Two-step sign-in is not available yet.</p>)}
    {step === "password" && <form onSubmit={submit(async (values) => { setSetup(await api.twoFactor.setup({ password: values.password })); setStep("scan"); })}>{password}{buttons("Continue")}</form>}
    {step === "scan" && setup && <form onSubmit={submit(async ({ code }) => {
      const result = await api.twoFactor.enable<{ recoveryCodes: string[] }>({ code });
      setCodes(result.recoveryCodes);
      setSetup(null);
      setStep("idle");
    })}>
      <p>1. In your authenticator app, add an account and scan this code.</p>
      <QrCode qr={setup.qr} label="QR code for your authenticator app" />
      <p>Cannot scan? Type this key into the app: <code className="vg-key">{setup.secret.match(/.{1,4}/g)?.join(" ")}</code></p>
      <p>2. Enter the code the app shows. Your other devices will be signed out.</p>
      <CodeField label="6-digit code" recovery={false} />{buttons("Turn on")}
    </form>}
    {step === "off" && <form onSubmit={submit(async (values) => { await api.twoFactor.disable(values); setStep("idle"); await load(); })}>{password}<CodeField />{buttons("Turn off")}</form>}
  </section>;
}
