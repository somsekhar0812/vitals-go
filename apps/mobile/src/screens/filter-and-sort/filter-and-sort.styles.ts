import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, justifyContent: "flex-end", backgroundColor: colors.background },
  sheet: { flex: 1, width: "100%", maxWidth: 680, alignSelf: "center", backgroundColor: colors.background },
  handle: { alignSelf: "center", width: 38, height: 4, marginTop: 8, borderRadius: 4, backgroundColor: "#BACBD7" },
  header: { minHeight: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: "#D5E3ED" },
  headerAction: { minWidth: 54, minHeight: 44, justifyContent: "center" },
  title: { color: colors.text, fontSize: 18, fontWeight: "700" },
  link: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  content: { paddingHorizontal: 20, paddingBottom: 20 },
  intro: { marginTop: 16, marginBottom: 10, color: colors.muted, fontSize: 13, lineHeight: 19 },
  unavailable: { minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, borderBottomWidth: 1, borderBottomColor: "#E7EFF5" },
  label: { color: colors.text, fontSize: 14, fontWeight: "600" },
  status: { color: colors.muted, fontSize: 12 },
  section: { marginTop: 22, marginBottom: 8, color: colors.text, fontSize: 16, fontWeight: "700" },
  option: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: "#E7EFF5" },
  optionText: { flex: 1, color: colors.text, fontSize: 14 },
  radio: { color: colors.primary, fontSize: 18 },
  note: { marginTop: 12, color: colors.muted, fontSize: 13, lineHeight: 19 },
  error: { marginTop: 12, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  retry: { minHeight: 44, justifyContent: "center" },
  footer: { paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: 1, borderTopColor: "#D5E3ED", backgroundColor: colors.background },
  apply: { minHeight: 50, alignItems: "center", justifyContent: "center", borderRadius: 13, backgroundColor: colors.primary },
  applyText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" }
});
