import { useEffect, useState } from "react";
import { router } from "expo-router";
import { StyleSheet, Switch, Text, View } from "react-native";
import { Action, Body, Card, Message, Note, Page, Section } from "@/components/Page";
import { QrCode, type QrDrawing } from "@/components/QrCode";
import { colors } from "@/theme/colors";
import { authenticatedApi } from "@/utils/authenticated-api";
import { useAction, useLoad } from "@/utils/use-request";
import { cardChoices, openedText, type CardField, type CardStatus } from "./health-card-qr.logic";

export function HealthCardQrScreen() {
  const { data: status, error: loadError, reload } = useLoad(async (signal) => (await authenticatedApi(signal)).healthCard.status<CardStatus>());
  const { busy, error, run } = useAction();
  const [fields, setFields] = useState<CardField[]>(["emergencyContact"]);
  const [code, setCode] = useState<{ qr: QrDrawing; expiresAt: string } | null>(null);

  // Shows when it is opened, and hides a code that has stopped working.
  useEffect(() => {
    if (!code) return;
    const timer = setInterval(() => { if (new Date(code.expiresAt) <= new Date()) setCode(null); reload(); }, 15_000);
    return () => clearInterval(timer);
  }, [code, reload]);

  const create = () => run(async () => { setCode(await (await authenticatedApi()).healthCard.create(fields)); reload(); });
  const stop = () => run(async () => { await (await authenticatedApi()).healthCard.stop(); setCode(null); reload(); });
  return <Page title="Health card" intro="Show a few details to someone helping you.">
    <Message error={error ?? loadError} />
    {code ? <Card><View style={styles.center}><QrCode qr={code.qr} label="Your health card QR code" /></View><Body>{`Ask the person helping you to scan this with their phone camera. It works until ${new Date(code.expiresAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`}</Body></Card> : <>
      <Section>Your name is always shown. What else?</Section>
      {cardChoices.map(({ key, label }) => <View key={key} style={styles.choice}><Text style={styles.choiceText}>{label}</Text><Switch accessibilityLabel={`Show ${label.toLowerCase()}`} value={fields.includes(key)} onValueChange={(on) => setFields(on ? [...fields, key] : fields.filter((item) => item !== key))} trackColor={{ true: colors.secondary }} /></View>)}
    </>}
    {status?.active ? <Body>{openedText(status)}</Body> : null}
    {!code ? <Action label={busy ? "Please wait…" : status?.active ? "Make a new code" : "Show my QR code"} disabled={busy} onPress={() => void create()} /> : null}
    {status?.active ? <Action label="Stop this code now" kind="secondary" disabled={busy} onPress={() => void stop()} /> : null}
    <Action label="Change my details" kind="secondary" onPress={() => router.push("/traveler-profile-and-preferences")} />
    <Note>Anyone who scans the code can see these details for 15 minutes. It never opens your medical documents. To share a document, use Medical Locker.</Note>
  </Page>;
}

const styles = StyleSheet.create({
  center: { alignItems: "center" },
  choice: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: colors.border },
  choiceText: { color: colors.text, fontSize: 15 },
});
