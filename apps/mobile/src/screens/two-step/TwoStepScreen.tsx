import { useState } from "react";
import { Linking } from "react-native";
import { Action, Body, Card, Input, Message, Note, Page, Section } from "@/components/Page";
import { QrCode, type QrDrawing } from "@/components/QrCode";
import { authenticatedApi } from "@/utils/authenticated-api";
import { useAction, useLoad } from "@/utils/use-request";
import { authenticatorLink, spacedKey } from "./two-step.logic";

type Status = { available: boolean; enabled: boolean; recoveryCodesLeft: number };
type Setup = { secret: string; qr: QrDrawing };

export function TwoStepScreen() {
  const { data: status, error: loadError, reload } = useLoad(async (signal) => (await authenticatedApi(signal)).twoFactor.status<Status>());
  const { busy, error, setError, run } = useAction();
  const [step, setStep] = useState<"idle" | "password" | "add" | "off">("idle");
  const [setup, setSetup] = useState<Setup | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showQr, setShowQr] = useState(false);

  const show = (next: typeof step) => { setStep(next); setPassword(""); setCode(""); setError(null); };
  const begin = () => run(async () => { setSetup(await (await authenticatedApi()).twoFactor.setup<Setup>({ password })); show("add"); });
  const turnOn = () => run(async () => {
    setCodes((await (await authenticatedApi()).twoFactor.enable<{ recoveryCodes: string[] }>({ code: code.trim() })).recoveryCodes);
    setSetup(null);
    show("idle");
  });
  const turnOff = () => run(async () => { await (await authenticatedApi()).twoFactor.disable({ password, code: code.trim() }); show("idle"); reload(); });
  const openApp = () => run(async () => {
    try { await Linking.openURL(authenticatorLink(setup!.secret)); }
    catch { throw new Error("No authenticator app was found. Install one, or type the key into it yourself."); }
  });
  const passwordField = <Input label="Your password" autoCapitalize="none" autoComplete="current-password" secureTextEntry maxLength={128} value={password} onChangeText={setPassword} />;
  const codeField = (label: string) => <Input label={label} autoCapitalize="characters" autoComplete="one-time-code" autoCorrect={false} maxLength={20} value={code} onChangeText={setCode} />;

  return <Page title="Two-step sign-in" intro="After your password, you also enter a code from an app on your phone. Someone who learns your password still cannot get in.">
    <Message error={error ?? loadError} />
    {loadError ? <Action label="Try again" kind="secondary" onPress={reload} /> : null}
    {!status && !loadError ? <Note>Loading…</Note> : null}
    {codes ? <>
      <Section>It is on. Save these recovery codes now</Section>
      <Body>Each code works once if you lose your phone. They will not be shown again. Write them down and keep them away from this phone.</Body>
      <Card>{codes.map((item) => <Body key={item} strong>{item}</Body>)}</Card>
      <Action label="I have saved them" onPress={() => { setCodes(null); reload(); }} />
    </> : null}
    {status && !codes && step === "idle" ? status.enabled
      ? <><Card><Body strong>On</Body><Body>{`${status.recoveryCodesLeft} recovery ${status.recoveryCodesLeft === 1 ? "code" : "codes"} left.`}</Body></Card><Action label="Turn off" kind="secondary" onPress={() => show("off")} /></>
      : status.available
        ? <><Card><Body strong>Off</Body><Body>You need an authenticator app, such as Google Authenticator or Microsoft Authenticator.</Body></Card><Action label="Turn on" onPress={() => show("password")} /></>
        : <Note>Two-step sign-in is not available yet.</Note> : null}
    {step === "password" ? <>{passwordField}<Action label={busy ? "Please wait…" : "Continue"} disabled={busy || password.length < 12} onPress={() => void begin()} /></> : null}
    {step === "add" && setup ? <>
      <Section>1. Add VitalsGo to your authenticator app</Section>
      <Action label="Open my authenticator app" kind="secondary" onPress={() => void openApp()} />
      <Body>Or type this key into it:</Body>
      <Card tone="tint"><Body strong>{spacedKey(setup.secret)}</Body></Card>
      {showQr ? <Card><QrCode qr={setup.qr} label="QR code for an authenticator app on another phone" /></Card> : <Action label="Show a QR code for another phone" kind="secondary" onPress={() => setShowQr(true)} />}
      <Section>2. Enter the code it shows</Section>
      {codeField("6-digit code")}
      <Note>Your other devices will be signed out.</Note>
      <Action label={busy ? "Please wait…" : "Turn on"} disabled={busy || !code.trim()} onPress={() => void turnOn()} />
    </> : null}
    {step === "off" ? <>{passwordField}{codeField("6-digit code or recovery code")}<Action label={busy ? "Please wait…" : "Turn off"} kind="danger" disabled={busy || password.length < 12 || !code.trim()} onPress={() => void turnOff()} /></> : null}
    {step !== "idle" ? <Action label="Cancel" kind="secondary" disabled={busy} onPress={() => { setSetup(null); show("idle"); }} /> : null}
  </Page>;
}
