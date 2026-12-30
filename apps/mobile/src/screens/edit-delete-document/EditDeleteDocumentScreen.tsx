import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, TextInput } from "react-native";
import { Choices } from "@/components/Choices";
import { documentCategoryChoices } from "@/screens/upload-medical-document/upload-medical-document.logic";
import { authenticatedApi } from "@/utils/authenticated-api";
import { confirmAction } from "@/utils/confirm";
import { useAction, useLoad } from "@/utils/use-request";
import { styles } from "./edit-delete-document.styles";

type Details = { title: string; category: string };

export function EditDeleteDocumentScreen() {
  const params = useLocalSearchParams<{ documentId?: string }>();
  const documentId = params.documentId ?? "";
  const [edits, setEdits] = useState<Partial<Details>>({});
  const { busy, error, setError, run } = useAction();
  const { data, error: loadError, reload } = useLoad(async (signal) => (await authenticatedApi(signal)).medicalDocuments.get<Details>(documentId));
  const title = edits.title ?? data?.title ?? "";
  const category = edits.category ?? data?.category ?? "other";

  const save = async () => {
    if (!title.trim()) { setError("Enter a name for the document."); return; }
    if (await run(async () => { await (await authenticatedApi()).medicalDocuments.update(documentId, { title: title.trim(), category }); })) router.back();
  };
  const remove = () => confirmAction("Delete this document?", "The file will be permanently removed.", "Delete", () => {
    void run(async () => { await (await authenticatedApi()).medicalDocuments.remove(documentId); }).then((done) => { if (done) router.replace("/(tabs)/medical-locker"); });
  });

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Text accessibilityRole="header" style={styles.title}>Edit or delete document</Text>
    {!data && !loadError ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading…</Text> : null}
    {loadError ? <><Text accessibilityRole="alert" style={styles.error}>{loadError}</Text><Pressable accessibilityRole="button" onPress={reload} style={styles.action}><Text style={styles.actionText}>Try again</Text></Pressable></> : null}
    {data ? <>
      <Text style={styles.note}>Document name</Text>
      <TextInput accessibilityLabel="Document name" maxLength={150} editable={!busy} value={title} onChangeText={(value) => setEdits((current) => ({ ...current, title: value }))} style={{ minHeight: 48, marginTop: 6, paddingHorizontal: 13, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 12, backgroundColor: "#FFFFFF", fontSize: 15 }} />
      <Choices label="What is it?" options={documentCategoryChoices} value={category} onChange={(value) => setEdits((current) => ({ ...current, category: value }))} disabled={busy} />
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => void save()} style={styles.action}><Text style={styles.actionText}>{busy ? "Please wait…" : "Save"}</Text></Pressable>
      <Pressable accessibilityRole="button" disabled={busy} onPress={remove} style={[styles.action, { backgroundColor: "#9B2C25" }]}><Text style={styles.actionText}>Delete document</Text></Pressable>
    </> : null}
    <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Back</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
