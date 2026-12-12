import { useCallback, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import type { Profile } from "@vitalsgo/contracts";
import { healthCardPurpose, qrPlaceholderLabel, summarizeHealthCardProfile } from "./health-card-qr.logic";
import { healthCardProfileError, loadHealthCardProfile } from "./health-card-qr.service";
import { styles } from "./health-card-qr.styles";

export function HealthCardQrScreen() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setLoading(true); setError(null); setProfile(null);
    loadHealthCardProfile(controller.signal)
      .then(setProfile)
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(healthCardProfileError(cause)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]));

  const summary = profile ? summarizeHealthCardProfile(profile) : null;

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Health card</Text>
    <Text style={styles.intro}>A future way to share a secure access credential with a care provider.</Text>
    {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading your profile summary…</Text> : null}
    {error ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" disabled={loading} onPress={() => setRetry((count) => count + 1)} style={styles.action}><Text style={styles.actionText}>Retry</Text></Pressable></> : null}
    {summary ? <>
      <View style={styles.card}>
        <Text style={styles.label}>Name</Text><Text style={styles.value}>{summary.fullName ?? "Not provided"}</Text>
        <Text style={styles.label}>Preferred language</Text><Text style={styles.value}>{summary.language ?? "Not provided"}</Text>
      </View>
      <View accessible accessibilityLabel="QR prototype placeholder, not scannable and contains no access token" style={styles.qrPlaceholder}>
        <Text style={styles.qrTitle}>{qrPlaceholderLabel}</Text>
        <Text style={styles.qrSubtitle}>No access token or medical data is encoded.</Text>
      </View>
      <Text style={styles.notice}>PROTOTYPE ONLY · No secure health-card token service is configured. This placeholder cannot be scanned or used to access records.</Text>
      <Text style={styles.note}>{healthCardPurpose}</Text>
    </> : null}
    <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Back to Profile</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
