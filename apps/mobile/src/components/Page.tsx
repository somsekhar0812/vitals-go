import type { ReactNode } from "react";
import { router } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { colors } from "@/theme/colors";

/** The usual layout for a secondary screen: back link, title, short explanation. */
export function Page({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return <SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home"))} style={styles.back}><Text style={styles.link}>‹  Back</Text></Pressable>
    <Text accessibilityRole="header" style={styles.title}>{title}</Text>
    {intro ? <Text style={styles.body}>{intro}</Text> : null}
    {children}
  </ScrollView></SafeAreaView>;
}

export function Section({ children }: { children: string }) {
  return <Text accessibilityRole="header" style={styles.section}>{children}</Text>;
}

export function Card({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "tint" | "teal" }) {
  return <View style={[styles.card, tone === "tint" && { backgroundColor: colors.tint }, tone === "teal" && { backgroundColor: colors.tealTint }]}>{children}</View>;
}

export function Body({ children, strong = false }: { children: ReactNode; strong?: boolean }) {
  return <Text style={[styles.body, strong && styles.strong]}>{children}</Text>;
}

export function Note({ children }: { children: ReactNode }) {
  return <Text style={styles.note}>{children}</Text>;
}

/** Shows a problem, or a good result, and reads it out. */
export function Message({ error, success }: { error?: string | null; success?: string | null }) {
  if (error) return <Text accessibilityRole="alert" style={styles.error}>{error}</Text>;
  return success ? <Text accessibilityLiveRegion="polite" style={styles.success}>{success}</Text> : null;
}

export function Action({ label, onPress, kind = "primary", disabled = false }: { label: string; onPress: () => void; kind?: "primary" | "secondary" | "danger"; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[styles.action, kind === "secondary" && styles.secondary, kind === "danger" && styles.danger, disabled && styles.disabled]}>
    <Text style={[styles.actionText, kind === "secondary" && styles.secondaryText]}>{label}</Text>
  </Pressable>;
}

export function Input({ label, multiline, ...props }: TextInputProps & { label: string }) {
  return <View><Text style={styles.label}>{label}</Text><TextInput accessibilityLabel={label} placeholderTextColor={colors.muted} multiline={multiline} style={[styles.input, multiline && styles.multiline]} {...props} /></View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 560, alignSelf: "center", paddingHorizontal: 24, paddingTop: 18, paddingBottom: 40 },
  back: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  link: { color: colors.primary, fontSize: 15, fontWeight: "600" },
  title: { marginTop: 12, color: colors.text, fontSize: 28, lineHeight: 36, fontWeight: "700" },
  section: { marginTop: 26, color: colors.text, fontSize: 18, fontWeight: "700" },
  body: { marginTop: 8, color: colors.text, fontSize: 15, lineHeight: 22 },
  strong: { fontWeight: "700" },
  note: { marginTop: 10, color: colors.muted, fontSize: 13, lineHeight: 19 },
  card: { marginTop: 12, padding: 16, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surface },
  error: { marginTop: 14, color: colors.error, fontSize: 14, lineHeight: 20 },
  success: { marginTop: 14, color: colors.success, fontSize: 14, lineHeight: 20 },
  action: { minHeight: 50, marginTop: 14, paddingHorizontal: 16, paddingVertical: 12, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.primary, borderRadius: 14, backgroundColor: colors.primary },
  actionText: { color: colors.primaryText, fontSize: 15, fontWeight: "700", textAlign: "center" },
  secondary: { backgroundColor: colors.surface },
  secondaryText: { color: colors.primary },
  danger: { borderColor: colors.error, backgroundColor: colors.error },
  disabled: { opacity: 0.55 },
  label: { marginTop: 16, marginBottom: 7, color: colors.text, fontSize: 14, fontWeight: "600" },
  input: { minHeight: 52, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 12, color: colors.text, fontSize: 16, backgroundColor: colors.surface },
  multiline: { minHeight: 110, textAlignVertical: "top" },
});
