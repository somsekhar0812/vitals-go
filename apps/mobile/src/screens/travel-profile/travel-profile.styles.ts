import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 540, alignSelf: "center", paddingHorizontal: 22, paddingTop: 18, paddingBottom: 24 },
  back: { minHeight: 44, minWidth: 44, alignSelf: "flex-start", justifyContent: "center", paddingHorizontal: 4 },
  backText: { color: colors.primary, fontSize: 16, fontWeight: "600" },
  title: { marginTop: 20, color: colors.text, fontSize: 28, lineHeight: 36, fontWeight: "700" },
  intro: { marginTop: 8, marginBottom: 20, color: colors.muted, fontSize: 15, lineHeight: 23 },
  label: { marginBottom: 7, color: colors.text, fontSize: 14, fontWeight: "600" },
  input: { minHeight: 50, paddingHorizontal: 13, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 12, backgroundColor: "#FFFFFF", color: colors.text, fontSize: 16 },
  field: { marginBottom: 16 },
  dateRow: { flexDirection: "row", gap: 10 },
  dateField: { flex: 1, minWidth: 0 },
  helper: { marginTop: 5, color: colors.muted, fontSize: 12, lineHeight: 18 },
  accommodation: { marginTop: 2, padding: 14, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 14, backgroundColor: "#FFFFFF" },
  accommodationTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  accommodationTitle: { flex: 1, color: colors.text, fontSize: 15, fontWeight: "700" },
  smallButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: 8 },
  actionText: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  stateText: { marginTop: 7, color: colors.muted, fontSize: 13, lineHeight: 19 },
  planNotice: { marginTop: 16, padding: 14, borderRadius: 14, backgroundColor: "#E4F0F8" },
  noticeText: { color: colors.text, fontSize: 13, lineHeight: 19 },
  error: { marginBottom: 10, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  success: { marginBottom: 10, color: "#216E4E", fontSize: 14, lineHeight: 20 },
  footer: { marginTop: "auto", paddingTop: 20, gap: 8 },
  save: { minHeight: 54, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: colors.primary },
  saveDisabled: { opacity: 0.55 },
  saveText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  skip: { minHeight: 48, alignItems: "center", justifyContent: "center" }
});
