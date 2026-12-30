import { useState } from "react";
import { router } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { Choices } from "@/components/Choices";
import { authenticatedApi } from "@/utils/authenticated-api";
import { useAction, useLoad } from "@/utils/use-request";
import { styles } from "./share-medical-information.styles";

type Hospital = { id: string; name: string; city: string };
type DocumentItem = { id: string; title: string };
const purposes = ["Appointment preparation", "Care coordination", "Second opinion"].map((value) => ({ value, label: value }));
const durations = [{ value: 24, label: "24 hours" }, { value: 168, label: "7 days" }, { value: 720, label: "30 days" }];

export function ShareMedicalInformationScreen() {
  const [documentIds, setDocumentIds] = useState<string[]>([]);
  const [hospitalId, setHospitalId] = useState<string | null>(null);
  const [purpose, setPurpose] = useState<string | null>(null);
  const [durationHours, setDurationHours] = useState(168);
  const { busy, error, setError, run } = useAction();
  const { data, error: loadError, reload } = useLoad(async (signal) => {
    const api = await authenticatedApi(signal);
    const [documents, recipients] = await Promise.all([
      api.medicalDocuments.list<DocumentItem>({ limit: 100 }),
      api.consents.recipients<{ items: Hospital[] }>(),
    ]);
    return { documents: documents.items, hospitals: recipients.items };
  });

  const share = async () => {
    if (documentIds.length === 0 || !hospitalId || !purpose) { setError("Choose at least one document, a hospital and a reason."); return; }
    if (documentIds.length > 20) { setError("Share up to 20 documents at a time."); return; }
    if (await run(async () => { await (await authenticatedApi()).consents.grant({ hospitalId, documentIds, purpose, durationHours }); })) router.replace("/sharing-management");
  };

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Share with a hospital</Text>
    <Text style={styles.intro}>Clinical staff and managers at the hospital can see and download what you choose, until the time you set.</Text>
    {!data && !loadError ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading…</Text> : null}
    {loadError ? <><Text accessibilityRole="alert" style={styles.error}>{loadError}</Text><Pressable accessibilityRole="button" onPress={reload} style={styles.action}><Text style={styles.actionText}>Try again</Text></Pressable></> : null}
    {data && data.documents.length === 0 ? <Text style={styles.notice}>Add a document to your Medical Locker first.</Text> : null}
    {data && data.documents.length > 0 && data.hospitals.length === 0 ? <Text style={styles.notice}>You can share with a hospital after you request an appointment there.</Text> : null}
    {data && data.documents.length > 0 && data.hospitals.length > 0 ? <>
      <Text accessibilityRole="header" style={styles.section}>Documents</Text>
      {data.documents.map((item) => {
        const chosen = documentIds.includes(item.id);
        return <Pressable key={item.id} accessibilityRole="checkbox" accessibilityState={{ checked: chosen, disabled: busy }} disabled={busy} onPress={() => setDocumentIds((ids) => chosen ? ids.filter((id) => id !== item.id) : [...ids, item.id])} style={styles.card}>
          <Text style={[styles.value, { marginTop: 0 }]}>{chosen ? "☑" : "☐"}  {item.title}</Text>
        </Pressable>;
      })}
      <Choices label="Hospital" options={data.hospitals.map((item) => ({ value: item.id, label: `${item.name}, ${item.city}` }))} value={hospitalId} onChange={setHospitalId} disabled={busy} />
      <Choices label="Why are you sharing?" options={purposes} value={purpose} onChange={setPurpose} disabled={busy} />
      <Choices label="Stop sharing after" options={durations} value={durationHours} onChange={setDurationHours} disabled={busy} />
      <Text style={styles.note}>You can stop at any time. Stopping cannot delete copies the hospital already downloaded.</Text>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={() => void share()} style={styles.action}><Text style={styles.actionText}>{busy ? "Sharing…" : "Share"}</Text></Pressable>
    </> : null}
    <View><Pressable accessibilityRole="button" onPress={() => router.push("/sharing-management")} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>See what is shared</Text></Pressable></View>
    <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Back</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
