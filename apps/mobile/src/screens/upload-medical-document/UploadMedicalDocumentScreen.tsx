import { useCallback, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { useFocusEffect, router } from "expo-router";
import type { PublicAppConfig } from "@vitalsgo/contracts";
import { getUploadServiceConfig, uploadConfigError } from "./upload-medical-document.service";
import { uploadRulesLabel, uploadUnavailableReason } from "./upload-medical-document.logic";
import { styles } from "./upload-medical-document.styles";

export function UploadMedicalDocumentScreen() {
  const [config, setConfig] = useState<PublicAppConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setLoading(true); setError(null);
    getUploadServiceConfig(controller.signal)
      .then(setConfig)
      .catch((cause: unknown) => { if (!controller.signal.aborted) { setConfig(null); setError(uploadConfigError(cause)); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]));

  const canUpload = false;

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Upload medical document</Text>
    <Text style={styles.intro}>Your documents require private storage and an authenticated upload authorization.</Text>
    {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Checking secure upload availability…</Text> : null}
    {error ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" disabled={loading} onPress={() => setRetry((count) => count + 1)} style={styles.action}><Text style={styles.actionText}>Retry availability check</Text></Pressable></> : null}
    {config ? <>
      <Text accessibilityRole="alert" style={styles.notice}>{uploadUnavailableReason(config)}</Text>
      <View style={styles.card}>
        <Text style={styles.label}>File requirements</Text>
        <Text style={styles.value}>{uploadRulesLabel(config)}</Text>
        <Text style={styles.label}>Upload authorization</Text>
        <Text style={styles.value}>An authenticated, server-issued private upload authorization is not available.</Text>
        <Text style={styles.label}>Privacy and safety</Text>
        <Text style={styles.value}>No file is selected, read, stored, or sent from this screen. Camera access and public file URLs are not used.</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Choose a medical document, unavailable" accessibilityState={{ disabled: !canUpload }} disabled={!canUpload} style={styles.action}><Text style={styles.actionText}>Choose a document · unavailable</Text></Pressable>
      <Text style={styles.note}>Progress, cancellation, and upload failure states appear only after a supported secure upload can begin.</Text>
    </> : null}
    <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Back to Medical Locker</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
