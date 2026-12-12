import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 680, alignSelf: "center", paddingHorizontal: 20, paddingTop: 18, paddingBottom: 30 },
  back: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start", paddingRight: 12 },
  backText: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  title: { marginTop: 8, color: colors.text, fontSize: 25, lineHeight: 33, fontWeight: "700" },
  intro: { marginTop: 7, color: colors.muted, fontSize: 14, lineHeight: 21 },
  disclosure: { marginTop: 15, padding: 14, borderRadius: 13, backgroundColor: "#E4F0F8", color: colors.text, fontSize: 13, lineHeight: 20 },
  section: { marginTop: 22, color: colors.text, fontSize: 17, fontWeight: "700" },
  helper: { marginTop: 5, color: colors.muted, fontSize: 13, lineHeight: 20 },
  card: { marginTop: 10, padding: 15, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 14, backgroundColor: "#FFFFFF" },
  row: { minHeight: 60, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, borderBottomWidth: 1, borderBottomColor: "#E7EFF5" },
  rowCopy: { flex: 1, minWidth: 0, paddingVertical: 10 },
  label: { color: colors.text, fontSize: 15, fontWeight: "600" },
  value: { marginTop: 3, color: colors.muted, fontSize: 13, lineHeight: 19 },
  privacyOption: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.primary, alignItems: "center", justifyContent: "center" },
  radioSelected: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  disabled: { opacity: 0.55 },
  error: { marginTop: 14, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  note: { marginTop: 10, color: colors.muted, fontSize: 13, lineHeight: 20 },
  preview: { marginTop: 10, padding: 16, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 14, backgroundColor: "#FFFFFF" },
  previewLabel: { color: colors.muted, fontSize: 11, fontWeight: "700", letterSpacing: 0.4, textTransform: "uppercase" },
  previewValue: { marginTop: 9, color: colors.text, fontSize: 15, lineHeight: 22 },
  action: { minHeight: 48, justifyContent: "center", alignItems: "center", marginTop: 18, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.primary },
  actionText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  secondary: { backgroundColor: "#E4F0F8" },
  secondaryText: { color: colors.primary, fontSize: 15, fontWeight: "700" }
});
