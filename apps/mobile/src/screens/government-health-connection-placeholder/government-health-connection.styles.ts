import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 520, alignSelf: "center", paddingHorizontal: 22, paddingTop: 18, paddingBottom: 24 },
  back: { minHeight: 44, minWidth: 44, alignSelf: "flex-start", justifyContent: "center", paddingHorizontal: 4 },
  link: { color: colors.primary, fontSize: 16, fontWeight: "600" },
  body: { flex: 1, justifyContent: "center", paddingVertical: 30 },
  eyebrow: { alignSelf: "flex-start", paddingHorizontal: 11, paddingVertical: 7, borderRadius: 999, backgroundColor: "#E4F0F8", color: colors.primary, fontSize: 12, fontWeight: "700", letterSpacing: 0.3 },
  title: { marginTop: 22, color: colors.text, fontSize: 28, lineHeight: 36, fontWeight: "700" },
  description: { marginTop: 12, color: colors.muted, fontSize: 16, lineHeight: 25 },
  statusCard: { marginTop: 24, padding: 16, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 16, backgroundColor: "#FFFFFF" },
  statusTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
  statusCopy: { marginTop: 6, color: colors.muted, fontSize: 14, lineHeight: 21 },
  footer: { marginTop: "auto", paddingTop: 20 },
  button: { minHeight: 54, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: colors.primary },
  buttonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" }
});
