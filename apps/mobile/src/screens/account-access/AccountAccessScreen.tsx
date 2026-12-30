import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, TextInput } from "react-native";
import { accountErrorMessage, needsCode, validateAccountInput, type AccountMode } from "./account-access-validation";
import { registerAccount, signIn } from "./account-access-service";
import { styles } from "./account-access.styles";

export function AccountAccessScreen({ initialMode }: { initialMode?: AccountMode }) {
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<AccountMode>(initialMode ?? (params.mode === "signin" ? "signin" : "register"));
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [askCode, setAskCode] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const validation = validateAccountInput(mode, fullName, email, password);
    if (validation) { setError(validation); return; }
    setBusy(true);
    setError(null);
    try {
      const input = { email: email.trim().toLowerCase(), password };
      if (mode === "register") await registerAccount({ ...input, fullName: fullName.trim() });
      else await signIn({ ...input, ...(askCode && code.trim() ? { code: code.trim() } : {}) });
      router.replace(mode === "register" ? "/profile-setup" : "/(tabs)/home");
    } catch (cause) {
      if (needsCode(cause)) setAskCode(true);
      setError(accountErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" accessibilityLabel="Back to welcome" onPress={() => router.replace("/welcome")} style={styles.back}>
          <Text style={styles.link}>‹  Back</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.title}>{mode === "register" ? "Create your account" : "Sign in to VitalsGo"}</Text>
        <Text style={styles.intro}>{mode === "register" ? "Create an account to keep your care journey and preferences together." : "Use your email and password to access your account."}</Text>

        {mode === "register" ? <>
          <Text style={styles.label}>Full name</Text>
          <TextInput accessibilityLabel="Full name, required" autoComplete="name" autoCapitalize="words" maxLength={120} onChangeText={setFullName} placeholder="Your name" style={styles.input} value={fullName} />
        </> : null}
        <Text style={styles.label}>Email</Text>
        <TextInput accessibilityLabel="Email address, required" autoComplete="email" autoCapitalize="none" keyboardType="email-address" maxLength={254} onChangeText={setEmail} placeholder="you@example.com" style={styles.input} value={email} />
        <Text style={styles.label}>Password</Text>
        <TextInput accessibilityLabel="Password, required" autoComplete={mode === "register" ? "new-password" : "current-password"} autoCapitalize="none" onChangeText={setPassword} placeholder="At least 12 characters" secureTextEntry style={styles.input} value={password} />
        {mode === "signin" && askCode ? <>
          <Text style={styles.label}>6-digit code from your authenticator app</Text>
          <TextInput accessibilityLabel="Sign-in code or recovery code" autoComplete="one-time-code" autoCapitalize="characters" autoCorrect={false} autoFocus maxLength={20} onChangeText={setCode} style={styles.input} value={code} />
          <Text style={styles.notice}>Lost your phone? Enter one of your recovery codes instead.</Text>
        </> : null}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={() => void submit()} style={[styles.submit, busy && styles.submitDisabled]}>
          <Text style={styles.submitText}>{busy ? "Please wait…" : mode === "register" ? "Create account" : "Sign in"}</Text>
        </Pressable>
        {mode === "signin" ? <Pressable accessibilityRole="button" disabled={busy} onPress={() => router.push("/forgot-password")} style={styles.switch}><Text style={styles.link}>Forgot password?</Text></Pressable> : null}
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => { setMode(mode === "register" ? "signin" : "register"); setError(null); setAskCode(false); setCode(""); }} style={styles.switch}>
          <Text style={styles.link}>{mode === "register" ? "Already have an account? Sign in" : "New to VitalsGo? Create an account"}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
