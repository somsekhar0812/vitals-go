import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 520, alignSelf: "center", paddingHorizontal: 24, paddingTop: 18, paddingBottom: 32 },
  back: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  link: { color: colors.primary, fontSize: 15, fontWeight: "600" },
  title: { marginTop: 22, color: colors.text, fontSize: 30, lineHeight: 38, fontWeight: "700" },
  intro: { marginTop: 8, marginBottom: 26, color: colors.muted, fontSize: 15, lineHeight: 22 },
  label: { marginTop: 16, marginBottom: 7, color: colors.text, fontSize: 14, fontWeight: "600" },
  input: { minHeight: 52, paddingHorizontal: 14, borderWidth: 1, borderColor: "#C5D8E6", borderRadius: 12, color: colors.text, fontSize: 16, backgroundColor: "#FFFFFF" },
  notice: { marginTop: 14, color: colors.muted, fontSize: 13, lineHeight: 20 },
  error: { marginTop: 18, color: "#A52A2A", fontSize: 14, lineHeight: 20 },
  submit: { minHeight: 54, marginTop: 22, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: colors.primary },
  submitDisabled: { opacity: 0.55 },
  submitText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  switch: { minHeight: 48, marginTop: 10, alignItems: "center", justifyContent: "center" },
});
