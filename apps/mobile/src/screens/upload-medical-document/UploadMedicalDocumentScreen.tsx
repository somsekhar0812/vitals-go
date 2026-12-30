import { useState } from "react";
import * as DocumentPicker from "expo-document-picker";
import { router } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { Choices } from "@/components/Choices";
import { authenticatedApi } from "@/utils/authenticated-api";
import { useAction } from "@/utils/use-request";
import { documentCategoryChoices, fileProblem } from "./upload-medical-document.logic";
import { styles } from "./upload-medical-document.styles";

type Category = (typeof documentCategoryChoices)[number]["value"];

export function UploadMedicalDocumentScreen() {
  const [file, setFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [category, setCategory] = useState<Category>("lab-report");
  const { busy, error, setError, run } = useAction();

  const choose = () => run(async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: ["application/pdf", "image/jpeg", "image/png"], copyToCacheDirectory: true, multiple: false });
    if (result.canceled) return;
    const problem = fileProblem(result.assets[0]);
    if (problem) throw new Error(problem);
    setFile(result.assets[0]);
  });

  const upload = async () => {
    if (!file) { setError("Choose a file first."); return; }
    const saved = await run(async () => {
      const form = new FormData();
      form.append("title", file.name.slice(0, 150));
      form.append("category", category);
      // Browsers give a File. Phones send the file from its address.
      form.append("file", file.file ?? ({ uri: file.uri, name: file.name, type: file.mimeType ?? "application/octet-stream" } as unknown as Blob));
      await (await authenticatedApi()).medicalDocuments.upload(form);
    });
    if (saved) router.replace("/(tabs)/medical-locker");
  };

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Add a document</Text>
    <Text style={styles.intro}>PDF, JPG or PNG, up to 10 MB. Only you can open it unless you share it.</Text>
    <Text style={styles.notice}>VitalsGo is still being tested. Please do not add real medical records yet.</Text>
    {file ? <View style={styles.card}><Text style={styles.label}>Chosen file</Text><Text style={styles.value}>{file.name}</Text></View> : null}
    <Pressable accessibilityRole="button" disabled={busy} onPress={() => void choose()} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>{file ? "Choose a different file" : "Choose a file"}</Text></Pressable>
    <Choices label="What is it?" options={documentCategoryChoices} value={category} onChange={setCategory} disabled={busy} />
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy || !file }} disabled={busy || !file} onPress={() => void upload()} style={[styles.action, (busy || !file) && { opacity: 0.5 }]}><Text style={styles.actionText}>{busy ? "Please wait…" : "Add to Medical Locker"}</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Back</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
