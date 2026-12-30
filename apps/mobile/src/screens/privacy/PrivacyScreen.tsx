import { useState } from "react";
import { Share } from "react-native";
import { router } from "expo-router";
import { Action, Body, Card, Message, Note, Page, Section } from "@/components/Page";
import { authenticatedApi } from "@/utils/authenticated-api";
import { confirmAction } from "@/utils/confirm";
import { useAction, useLoad } from "@/utils/use-request";

export function PrivacyScreen() {
  const { data: active, error: loadError, reload } = useLoad(async (signal) =>
    (await (await authenticatedApi(signal)).consents.list<{ status: string }>({ limit: 100 })).items.filter((item) => item.status === "active").length);
  const { busy, error, run } = useAction();
  const [done, setDone] = useState<string | null>(null);
  const stopAll = () => confirmAction("Stop all sharing?", "No hospital will be able to open your documents. They may keep copies they already downloaded.", "Stop sharing", () => void run(async () => {
    await (await authenticatedApi()).consents.revokeAll();
    setDone("All sharing has stopped.");
    reload();
  }));
  const copy = () => run(async () => {
    const data = await (await authenticatedApi()).me.exportData<unknown>();
    await Share.share({ title: "My VitalsGo data", message: JSON.stringify(data, null, 2) });
  });
  return <Page title="Privacy" intro="See and control what happens to your information.">
    <Message error={error ?? loadError} success={done} />
    <Section>Who can open your documents</Section>
    <Card><Body>{active === null ? "Checking…" : active === 0 ? "No hospital can open your documents right now." : `You are sharing with hospitals ${active} ${active === 1 ? "time" : "times"} right now.`}</Body></Card>
    <Action label="See sharing and who opened what" kind="secondary" onPress={() => router.push("/sharing-management")} />
    {active ? <Action label="Stop all sharing" kind="danger" disabled={busy} onPress={stopAll} /> : null}
    <Section>Your data</Section>
    <Body>Save or send yourself a copy of your profile, appointments, sharing history, support messages and reviews.</Body>
    <Note>It is private. Choose carefully where you send it. Your medical files are in Medical Locker.</Note>
    <Action label={busy ? "Please wait…" : "Get a copy of my data"} kind="secondary" disabled={busy} onPress={() => void copy()} />
    <Section>More choices</Section>
    <Action label="Emails and phone notifications" kind="secondary" onPress={() => router.push("/notifications")} />
    <Action label="Health card QR code" kind="secondary" onPress={() => router.push("/health-card-qr")} />
    <Action label="Two-step sign-in" kind="secondary" onPress={() => router.push("/two-step")} />
    <Action label="Delete my account" kind="danger" onPress={() => router.push("/delete-account")} />
  </Page>;
}
