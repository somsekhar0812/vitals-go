import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 680, alignSelf: "center", paddingHorizontal: 20, paddingTop: 18, paddingBottom: 30 },
  back: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start", paddingRight: 12 },
  backText: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  title: { marginTop: 8, color: colors.text, fontSize: 25, lineHeight: 33, fontWeight: "700" },
  intro: { marginTop: 7, color: colors.muted, fontSize: 14, lineHeight: 21 },
  disclosure: { marginTop: 16, padding: 14, borderRadius: 13, backgroundColor: "#E4F0F8", color: colors.text, fontSize: 13, lineHeight: 20 },
  label: { marginTop: 20, color: colors.text, fontSize: 15, fontWeight: "700" },
  helper: { marginTop: 5, color: colors.muted, fontSize: 13, lineHeight: 19 },
  input: { minHeight: 108, marginTop: 9, padding: 13, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 12, backgroundColor: "#FFFFFF", color: colors.text, fontSize: 15, lineHeight: 22, textAlignVertical: "top" },
  counter: { marginTop: 5, color: colors.muted, fontSize: 12, textAlign: "right" },
  choices: { gap: 8, marginTop: 10 },
  choice: { minHeight: 48, justifyContent: "center", paddingHorizontal: 13, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 12, backgroundColor: "#FFFFFF" },
  choiceSelected: { borderColor: colors.primary, backgroundColor: "#E4F0F8" },
  choiceText: { color: colors.text, fontSize: 14, fontWeight: "600" },
  error: { marginTop: 12, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  action: { minHeight: 50, justifyContent: "center", alignItems: "center", marginTop: 18, paddingHorizontal: 15, borderRadius: 12, backgroundColor: colors.primary },
  actionText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  guidance: { marginTop: 22, padding: 16, borderWidth: 1, borderColor: "#E9D2C6", borderRadius: 14, backgroundColor: "#FFF0E9" },
  guidanceTitle: { color: "#713F30", fontSize: 16, fontWeight: "700" },
  guidanceCopy: { marginTop: 7, color: "#713F30", fontSize: 14, lineHeight: 21 },
  reset: { minHeight: 46, alignSelf: "flex-start", justifyContent: "center", marginTop: 8, paddingHorizontal: 4 },
  resetText: { color: colors.primary, fontSize: 14, fontWeight: "700" }
});
