import { useState } from "react";
import { router } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, TextInput } from "react-native";
import { styles } from "@/screens/account-access/account-access.styles";
import { authenticatedApi } from "@/utils/authenticated-api";
import { confirmAction } from "@/utils/confirm";
import * as SecureStore from "@/utils/secure-storage";
import { useAction } from "@/utils/use-request";

export function DeleteAccountScreen() {
  const [password, setPassword] = useState("");
  const { busy, error, setError, run } = useAction();
  const submit = () => {
    if (!password) { setError("Enter your password."); return; }
    confirmAction("Delete your account?", "This cannot be undone.", "Delete", () => {
      void run(async () => {
        await (await authenticatedApi()).me.delete({ password });
        await SecureStore.deleteItemAsync("vitalsgo.accessToken");
      }).then((done) => { if (done) router.replace("/welcome"); });
    });
  };
  return <SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.back}><Text style={styles.link}>‹  Keep my account</Text></Pressable>
    <Text accessibilityRole="header" style={styles.title}>Delete your account</Text>
    <Text style={styles.intro}>Your medical files, personal details, notifications and sharing will be deleted. Upcoming appointments will be cancelled.</Text>
    <Text style={styles.intro}>Hospitals keep the date and doctor of past appointments, and any files they already downloaded.</Text>
    <Text style={styles.label}>Your password</Text>
    <TextInput accessibilityLabel="Your password, required" autoComplete="current-password" autoCapitalize="none" secureTextEntry onChangeText={setPassword} style={styles.input} value={password} />
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={submit} style={[styles.submit, { backgroundColor: "#9B2C25" }, busy && styles.submitDisabled]}><Text style={styles.submitText}>{busy ? "Deleting…" : "Delete my account"}</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
