import { useCallback, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import type { PublicAppConfig } from "@vitalsgo/contracts";
import { getSharingManagementConfig } from "./sharing-management.service";
import { sharingManagementUnavailable, unavailableGrantMessage, unavailableHistoryMessage } from "./sharing-management.logic";
import { styles } from "./sharing-management.styles";

const grantStates = ["Active grants", "Expired grants", "Revoked grants"];

export function SharingManagementScreen() {
  const [config, setConfig] = useState<PublicAppConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setLoading(true); setError(null); setConfig(null);
    getSharingManagementConfig(controller.signal)
      .then(setConfig)
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Sharing status could not be checked."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]));

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Sharing management</Text>
    <Text style={styles.intro}>Review and revoke access only when the server can verify each grant and record its status.</Text>
    {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Checking sharing service…</Text> : null}
    {error ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" disabled={loading} onPress={() => setRetry((count) => count + 1)} style={styles.action}><Text style={styles.actionText}>Retry</Text></Pressable></> : null}
    {config ? <>
      <Text accessibilityRole="alert" style={styles.notice}>{sharingManagementUnavailable(config)}</Text>
      {grantStates.map((label) => <View key={label}>
        <Text accessibilityRole="header" style={styles.section}>{label}</Text>
        <View style={styles.card}><Text style={styles.value}>{unavailableGrantMessage}</Text></View>
      </View>)}
      <Text accessibilityRole="header" style={styles.section}>Access history</Text>
      <View style={styles.card}><Text style={styles.value}>{unavailableHistoryMessage}</Text></View>
      <Text style={styles.note}>The app did not request grant or event records because the traveler consent endpoints are not implemented.</Text>
      <Text style={styles.note}>Revocation is unavailable. No client-side state can revoke or invalidate server access.</Text>
    </> : null}
    <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Back to sharing</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
