import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 620, alignSelf: "center", paddingHorizontal: 20, paddingTop: 18, paddingBottom: 32 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  back: { minWidth: 48, minHeight: 44, justifyContent: "center" },
  link: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  title: { flex: 1, color: colors.text, fontSize: 23, lineHeight: 30, fontWeight: "700" },
  intro: { marginTop: 9, color: colors.muted, fontSize: 14, lineHeight: 21 },
  section: { marginTop: 22, marginBottom: 8, color: colors.text, fontSize: 16, fontWeight: "700" },
  summary: { padding: 15, borderRadius: 14, backgroundColor: "#E4F0F8" },
  summaryTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
  summaryText: { marginTop: 5, color: colors.muted, fontSize: 13, lineHeight: 19 },
  fieldLabel: { marginTop: 20, marginBottom: 7, color: colors.text, fontSize: 14, fontWeight: "600" },
  value: { color: colors.text, fontSize: 15, lineHeight: 21 },
  input: { minHeight: 120, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 12, backgroundColor: "#FFFFFF", color: colors.text, fontSize: 15, lineHeight: 21, textAlignVertical: "top" },
  help: { marginTop: 6, color: colors.muted, fontSize: 12, lineHeight: 18 },
  privacy: { marginTop: 18, padding: 13, borderRadius: 12, backgroundColor: "#FFF0E9", color: "#713F30", fontSize: 13, lineHeight: 19 },
  error: { marginTop: 15, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  note: { marginTop: 12, color: colors.muted, fontSize: 13, lineHeight: 19 },
  action: { minHeight: 50, alignItems: "center", justifyContent: "center", marginTop: 20, paddingHorizontal: 14, borderRadius: 13, backgroundColor: colors.primary },
  actionDisabled: { opacity: 0.55 },
  actionText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700", textAlign: "center" },
  retry: { minHeight: 44, alignSelf: "flex-start", justifyContent: "center", marginTop: 4 }
});
