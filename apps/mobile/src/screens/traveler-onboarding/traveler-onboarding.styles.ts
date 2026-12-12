import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 520, alignSelf: "center", paddingHorizontal: 22, paddingTop: 18, paddingBottom: 24 },
  backButton: { minHeight: 44, minWidth: 44, alignSelf: "flex-start", justifyContent: "center", paddingHorizontal: 4 },
  link: { color: colors.primary, fontSize: 16, fontWeight: "600" },
  title: { marginTop: 20, color: colors.text, fontSize: 28, lineHeight: 36, fontWeight: "700" },
  intro: { marginTop: 8, marginBottom: 22, color: colors.muted, fontSize: 15, lineHeight: 23 },
  fieldLabel: { marginBottom: 7, color: colors.text, fontSize: 14, fontWeight: "600" },
  input: { minHeight: 52, paddingHorizontal: 14, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 12, backgroundColor: "#FFFFFF", color: colors.text, fontSize: 16 },
  help: { marginTop: 6, marginBottom: 18, color: colors.muted, fontSize: 13, lineHeight: 19 },
  sectionLabel: { marginBottom: 9, color: colors.text, fontSize: 14, fontWeight: "600" },
  languageList: { gap: 8 },
  languageOption: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 13, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 12, backgroundColor: "#FFFFFF" },
  languageSelected: { borderColor: colors.primary, backgroundColor: "#E4F0F8" },
  languageText: { color: colors.text, fontSize: 14, fontWeight: "500" },
  languageNative: { color: colors.muted, fontSize: 15 },
  contactCard: { marginTop: 20, padding: 14, borderRadius: 14, backgroundColor: "#E4F0F8" },
  contactTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
  contact: { marginTop: 7, color: colors.muted, fontSize: 14, lineHeight: 20 },
  notice: { marginTop: 14, color: colors.muted, fontSize: 13, lineHeight: 19 },
  footer: { marginTop: "auto", paddingTop: 22 },
  error: { marginBottom: 10, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  button: { minHeight: 54, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: colors.primary },
  disabled: { opacity: 0.5 },
  buttonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" }
});
