import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: 20, paddingTop: 18, paddingBottom: 30 },
  back: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start", paddingRight: 12 },
  backText: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  title: { marginTop: 8, color: colors.text, fontSize: 25, lineHeight: 33, fontWeight: "700" },
  intro: { marginTop: 7, color: colors.muted, fontSize: 14, lineHeight: 21 },
  section: { marginTop: 23, color: colors.text, fontSize: 17, fontWeight: "700" },
  card: { marginTop: 10, padding: 15, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 14, backgroundColor: "#FFFFFF" },
  faqQuestion: { color: colors.text, fontSize: 14, fontWeight: "700" },
  faqAnswer: { marginTop: 5, color: colors.muted, fontSize: 13, lineHeight: 20 },
  divider: { height: 1, marginVertical: 12, backgroundColor: "#E7EFF5" },
  note: { marginTop: 8, color: colors.muted, fontSize: 13, lineHeight: 20 },
  notice: { marginTop: 10, padding: 13, borderRadius: 12, backgroundColor: "#E4F0F8", color: colors.text, fontSize: 13, lineHeight: 20 },
  action: { minHeight: 48, justifyContent: "center", alignItems: "center", marginTop: 12, paddingHorizontal: 15, borderRadius: 12, backgroundColor: colors.primary },
  actionText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  secondary: { backgroundColor: "#E4F0F8" },
  secondaryText: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  danger: { backgroundColor: "#A43730" },
  input: { minHeight: 48, marginTop: 9, paddingHorizontal: 12, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 11, backgroundColor: "#FFFFFF", color: colors.text, fontSize: 15 },
  messageInput: { minHeight: 110, paddingTop: 12, textAlignVertical: "top" },
  error: { marginTop: 10, color: "#9B2C25", fontSize: 13, lineHeight: 20 },
  success: { marginTop: 10, color: colors.primary, fontSize: 13, lineHeight: 20, fontWeight: "600" },
  ticketSubject: { color: colors.text, fontSize: 14, fontWeight: "700" },
  ticketMeta: { marginTop: 4, color: colors.muted, fontSize: 12, lineHeight: 18 }
});
