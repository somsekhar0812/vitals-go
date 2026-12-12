import { useCallback, useState } from "react";
import { Linking, Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { isPreviewSupported, formatDocumentSize, type MedicalDocumentRecord } from "./document-preview.logic";
import { documentPreviewError, loadAuthorizedDocument, requestAuthorizedPreview } from "./document-preview.service";
import { styles } from "./document-preview.styles";

function param(value: string | string[] | undefined): string { return (Array.isArray(value) ? value[0] : value)?.trim() ?? ""; }

export function DocumentPreviewAndMetadataScreen() {
  const params = useLocalSearchParams<{ documentId?: string | string[] }>();
  const documentId = param(params.documentId);
  const [document, setDocument] = useState<MedicalDocumentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setLoading(true); setError(null); setPreviewError(null); setDocument(null);
    loadAuthorizedDocument(documentId, controller.signal)
      .then(setDocument)
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(documentPreviewError(cause)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [documentId, retry]));

  const openPreview = async () => {
    if (!document || !isPreviewSupported(document.mimeType) || opening) return;
    setOpening(true); setPreviewError(null);
    const controller = new AbortController();
    try {
      const url = await requestAuthorizedPreview(document.id, controller.signal);
      await Linking.openURL(url);
    } catch (cause) {
      setPreviewError(documentPreviewError(cause));
    } finally { setOpening(false); }
  };

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Document details</Text>
    <Text style={styles.intro}>Private metadata and preview access are checked against the document service.</Text>
    {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Checking your authorization…</Text> : null}
    {error ? <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Pressable accessibilityRole="button" disabled={loading} onPress={() => setRetry((count) => count + 1)} style={styles.action}><Text style={styles.actionText}>Retry authorization check</Text></Pressable></> : null}
    {document ? <>
      {document.source === "synthetic-demo" ? <Text style={styles.demo}>DEMO METADATA · not a live medical record</Text> : null}
      <View style={styles.card}>
        <Text style={styles.label}>Document</Text><Text style={styles.value}>{document.title}</Text>
        <Text style={styles.label}>Type</Text><Text style={styles.value}>{document.category} · {document.mimeType}</Text>
        <Text style={styles.label}>File size</Text><Text style={styles.value}>{formatDocumentSize(document.sizeBytes)}</Text>
        <Text style={styles.label}>Document date</Text><Text style={styles.value}>{document.documentDate ?? "Not supplied"}</Text>
        <Text style={styles.label}>Provider</Text><Text style={styles.value}>{document.providerName ?? "Not supplied"}</Text>
        {document.notes ? <><Text style={styles.label}>Notes</Text><Text style={styles.value}>{document.notes}</Text></> : null}
      </View>
      {isPreviewSupported(document.mimeType) ? <>
        <Pressable accessibilityRole="button" accessibilityLabel="Open authorized document preview in device viewer" accessibilityState={{ disabled: opening }} disabled={opening} onPress={() => void openPreview()} style={[styles.action, opening && styles.disabled]}><Text style={styles.actionText}>{opening ? "Requesting secure access…" : "Open authorized preview"}</Text></Pressable>
        <Text style={styles.note}>A fresh, short-lived authorization is requested before opening the file in a compatible device viewer.</Text>
      </> : <Text style={styles.notice}>Preview is not supported for this file type. The file will not be downloaded or opened.</Text>}
      {previewError ? <Text accessibilityRole="alert" style={styles.error}>{previewError}</Text> : null}
      <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/edit-delete-document/[documentId]", params: { documentId: document.id } })} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Edit or delete</Text></Pressable>
    </> : null}
    <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Back to Medical Locker</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
