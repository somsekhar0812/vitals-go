import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 520, alignSelf: "center", paddingHorizontal: 22, paddingTop: 18, paddingBottom: 20 },
  backButton: { minHeight: 44, minWidth: 44, alignSelf: "flex-start", justifyContent: "center", paddingHorizontal: 4 },
  backLabel: { color: colors.primary, fontSize: 16, fontWeight: "600" },
  heading: { marginTop: 22, color: colors.text, fontSize: 28, lineHeight: 36, fontWeight: "700" },
  subheading: { marginTop: 8, marginBottom: 22, color: colors.muted, fontSize: 15, lineHeight: 23 },
  list: { gap: 9 },
  option: { minHeight: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 15, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 14, backgroundColor: "#FFFFFF" },
  optionSelected: { borderColor: colors.primary, backgroundColor: "#E4F0F8" },
  languageNames: { flex: 1, flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 10 },
  languageName: { color: colors.text, fontSize: 15, fontWeight: "600" },
  nativeName: { color: colors.muted, fontSize: 16 },
  indicator: { width: 22, height: 22, marginLeft: 10, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: "#8295A3", borderRadius: 11 },
  indicatorSelected: { borderColor: colors.primary },
  indicatorDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary },
  note: { marginTop: 16, color: colors.muted, fontSize: 13, lineHeight: 19 },
  footer: { marginTop: "auto", paddingTop: 22 },
  error: { marginBottom: 10, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  continueButton: { minHeight: 54, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: colors.primary },
  continueDisabled: { opacity: 0.5 },
  continueLabel: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" }
});
