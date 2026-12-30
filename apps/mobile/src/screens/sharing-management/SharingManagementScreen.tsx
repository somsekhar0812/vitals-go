import { useState } from "react";
import { router } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { authenticatedApi } from "@/utils/authenticated-api";
import { confirmAction } from "@/utils/confirm";
import { useAction, useLoad } from "@/utils/use-request";
import { accessText, sharingStatusText, type Access, type Grant } from "./sharing-management.logic";
import { styles } from "./sharing-management.styles";

export function SharingManagementScreen() {
  const [views, setViews] = useState<Record<string, Access[]>>({});
  const { busy, error, run } = useAction();
  const { data: grants, error: loadError, reload } = useLoad(async (signal) =>
    (await (await authenticatedApi(signal)).consents.list<Grant>({ limit: 100 })).items);

  const showViews = (grant: Grant) => run(async () => {
    const log = await (await authenticatedApi()).consents.accessLog<Access>(grant.id, { limit: 50 });
    setViews((current) => ({ ...current, [grant.id]: log.items }));
  });
  const stop = (grant: Grant) => confirmAction("Stop sharing?", "The hospital can no longer open these documents. It may keep copies it already downloaded.", "Stop sharing", () => {
    void run(async () => { await (await authenticatedApi()).consents.revoke(grant.id); }).then((done) => { if (done) reload(); });
  });

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>What you are sharing</Text>
    <Text style={styles.intro}>See who can open your documents, and stop at any time.</Text>
    {!grants && !loadError ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading…</Text> : null}
    {loadError ? <><Text accessibilityRole="alert" style={styles.error}>{loadError}</Text><Pressable accessibilityRole="button" onPress={reload} style={styles.action}><Text style={styles.actionText}>Try again</Text></Pressable></> : null}
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    {grants?.length === 0 ? <Text style={styles.note}>You have not shared any documents.</Text> : null}
    {grants?.map((grant) => <View key={grant.id} style={styles.card}>
      <Text style={styles.value}>{grant.hospital?.name ?? "Hospital staff"}</Text>
      <Text style={styles.note}>{sharingStatusText(grant)}</Text>
      <Text style={styles.note}>{grant.documents.map((item) => item.title).join(", ") || "The shared documents were deleted."}</Text>
      {views[grant.id] ? views[grant.id].length === 0 ? <Text style={styles.note}>The hospital has not looked yet.</Text> : views[grant.id].map((item, index) => <Text key={index} style={styles.note}>• {accessText(item)}</Text>)
        : <Pressable accessibilityRole="button" disabled={busy} onPress={() => void showViews(grant)} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>See when it was viewed</Text></Pressable>}
      {grant.status === "active" ? <Pressable accessibilityRole="button" disabled={busy} onPress={() => stop(grant)} style={styles.action}><Text style={styles.actionText}>Stop sharing</Text></Pressable> : null}
    </View>)}
    <Pressable accessibilityRole="button" onPress={() => router.replace("/(tabs)/medical-locker")} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Back to Medical Locker</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
