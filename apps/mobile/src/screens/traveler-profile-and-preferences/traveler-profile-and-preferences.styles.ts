import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 700, alignSelf: "center", paddingHorizontal: 20, paddingTop: 18, paddingBottom: 30 },
  back: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start", paddingRight: 12 },
  backText: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  title: { marginTop: 8, color: colors.text, fontSize: 25, lineHeight: 33, fontWeight: "700" },
  intro: { marginTop: 7, color: colors.muted, fontSize: 14, lineHeight: 21 },
  section: { marginTop: 23, color: colors.text, fontSize: 17, fontWeight: "700" },
  field: { marginTop: 12 },
  label: { color: colors.text, fontSize: 14, fontWeight: "600" },
  input: { minHeight: 48, marginTop: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 11, backgroundColor: "#FFFFFF", color: colors.text, fontSize: 15 },
  readOnly: { marginTop: 6, padding: 12, borderRadius: 11, backgroundColor: "#EDF3F8", color: colors.muted, fontSize: 14 },
  option: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 8, paddingHorizontal: 13, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 11, backgroundColor: "#FFFFFF" },
  selected: { borderColor: colors.primary, backgroundColor: "#E4F0F8" },
  optionText: { color: colors.text, fontSize: 14, fontWeight: "600" },
  note: { marginTop: 8, color: colors.muted, fontSize: 13, lineHeight: 20 },
  card: { marginTop: 10, padding: 14, borderRadius: 14, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D5E3ED" },
  toggleRow: { minHeight: 55, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, borderBottomWidth: 1, borderBottomColor: "#E7EFF5" },
  toggleCopy: { flex: 1, minWidth: 0, paddingVertical: 8 },
  toggleTitle: { color: colors.text, fontSize: 14, fontWeight: "600" },
  toggleHint: { marginTop: 2, color: colors.muted, fontSize: 12, lineHeight: 18 },
  notice: { marginTop: 10, padding: 13, borderRadius: 12, backgroundColor: "#E4F0F8", color: colors.text, fontSize: 13, lineHeight: 20 },
  error: { marginTop: 14, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  success: { marginTop: 12, color: colors.primary, fontSize: 14, lineHeight: 20, fontWeight: "600" },
  button: { minHeight: 50, justifyContent: "center", alignItems: "center", marginTop: 18, borderRadius: 12, backgroundColor: colors.primary },
  buttonDisabled: { opacity: 0.55 },
  buttonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  secondary: { minHeight: 46, justifyContent: "center", alignItems: "center", marginTop: 8 },
  secondaryText: { color: colors.primary, fontSize: 14, fontWeight: "700" }
});
