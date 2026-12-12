import { useCallback, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Text } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import type { PublicAppConfig } from "@vitalsgo/contracts";
import { getDocumentMutationConfig } from "./edit-delete-document.service";
import { deletionDisclosure, documentMutationUnavailable } from "./edit-delete-document.logic";
import { styles } from "./edit-delete-document.styles";

function param(value: string | string[] | undefined): string { return (Array.isArray(value) ? value[0] : value)?.trim() ?? ""; }

export function EditDeleteDocumentScreen() {
  const params = useLocalSearchParams<{ documentId?: string | string[] }>();
  const documentId = param(params.documentId);
  const [config, setConfig] = useState<PublicAppConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setLoading(true); setError(null); setConfig(null);
    getDocumentMutationConfig(controller.signal)
      .then(setConfig)
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Document service status could not be checked."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]));

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Edit or delete document</Text>
    <Text style={styles.intro}>Changes require authenticated server authorization and a confirmed result.</Text>
    {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Checking document service…</Text> : null}
    {error ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" disabled={loading} onPress={() => setRetry((count) => count + 1)} style={styles.action}><Text style={styles.actionText}>Retry</Text></Pressable></> : null}
    {config ? <>
      <Text accessibilityRole="alert" style={styles.notice}>{documentMutationUnavailable(config)}</Text>
      <Text style={styles.note}>{documentId ? "Document reference received. Its metadata was not fetched on this screen." : "No document reference was supplied."}</Text>
      <Text style={styles.note}>Metadata edits, file replacement, and deletion are unavailable, so no changes have been made.</Text>
      <Text style={styles.note}>{deletionDisclosure}</Text>
    </> : null}
    <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Back to document details</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
