import { useCallback, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import type { PublicAppConfig } from "@vitalsgo/contracts";
import { getSharingConfig } from "./share-medical-information.service";
import { noShareSummary, sharingUnavailableMessage } from "./share-medical-information.logic";
import { styles } from "./share-medical-information.styles";

export function ShareMedicalInformationScreen() {
  const [config, setConfig] = useState<PublicAppConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setLoading(true); setError(null); setConfig(null);
    getSharingConfig(controller.signal)
      .then(setConfig)
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Sharing availability could not be checked."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]));

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Share medical information</Text>
    <Text style={styles.intro}>You should be able to choose exactly what to share, with whom, and for how long.</Text>
    {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Checking secure sharing availability…</Text> : null}
    {error ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" disabled={loading} onPress={() => setRetry((count) => count + 1)} style={styles.action}><Text style={styles.actionText}>Retry</Text></Pressable></> : null}
    {config ? <>
      <Text accessibilityRole="alert" style={styles.notice}>{sharingUnavailableMessage(config)} Sharing is disabled in this prototype.</Text>
      <Text accessibilityRole="header" style={styles.section}>Consent summary</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Records and fields</Text><Text style={styles.value}>Unavailable · none selected</Text>
        <Text style={styles.label}>Recipient</Text><Text style={styles.value}>Unavailable · recipient authentication is not implemented</Text>
        <Text style={styles.label}>Purpose</Text><Text style={styles.value}>Not set</Text>
        <Text style={styles.label}>Access expiry</Text><Text style={styles.value}>Not set</Text>
        <Text style={styles.label}>Current sharing status</Text><Text accessibilityLiveRegion="polite" style={styles.value}>{noShareSummary}</Text>
      </View>
      <Text style={styles.note}>Sharing requires server-enforced grants, recipient authentication, and auditable access. No consent request or external connection has been made.</Text>
      <Pressable accessibilityRole="button" onPress={() => router.push("/sharing-management")} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Manage existing access</Text></Pressable>
    </> : null}
    <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Back to Medical Locker</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
