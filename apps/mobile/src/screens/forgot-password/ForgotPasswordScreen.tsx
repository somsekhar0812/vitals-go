import { useState } from "react";
import { router } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, TextInput } from "react-native";
import { accountApi } from "@/screens/account-access/account-access-service";
import { styles } from "@/screens/account-access/account-access.styles";
import { useAction } from "@/utils/use-request";

export function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const { busy, error, setError, run } = useAction();
  const submit = async () => {
    const address = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) { setError("Enter a valid email address."); return; }
    if (await run(async () => { await accountApi().auth.forgotPassword({ email: address }); })) setSent(true);
  };
  return <SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Pressable accessibilityRole="button" onPress={() => router.replace("/sign-in")} style={styles.back}><Text style={styles.link}>‹  Back to sign in</Text></Pressable>
    <Text accessibilityRole="header" style={styles.title}>Forgot your password?</Text>
    {sent ? <Text accessibilityLiveRegion="polite" style={styles.intro}>If an account exists for that email, a link is on its way. It works for 30 minutes. Open it to choose a new password, then come back here to sign in.</Text> : <>
      <Text style={styles.intro}>We’ll email you a link to choose a new one.</Text>
      <Text style={styles.label}>Email</Text>
      <TextInput accessibilityLabel="Email address, required" autoComplete="email" autoCapitalize="none" keyboardType="email-address" maxLength={254} onChangeText={setEmail} placeholder="you@example.com" style={styles.input} value={email} />
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={() => void submit()} style={[styles.submit, busy && styles.submitDisabled]}><Text style={styles.submitText}>{busy ? "Please wait…" : "Email me a link"}</Text></Pressable>
    </>}
  </ScrollView></SafeAreaView>;
}
