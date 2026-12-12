import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: 18, paddingTop: 20, paddingBottom: 30 },
  title: { color: colors.text, fontSize: 25, lineHeight: 32, fontWeight: "700" },
  intro: { marginTop: 5, color: colors.muted, fontSize: 14, lineHeight: 21 },
  card: { marginTop: 16, padding: 16, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 15, backgroundColor: "#FFFFFF" },
  label: { marginTop: 12, color: colors.muted, fontSize: 12, fontWeight: "700", textTransform: "uppercase" },
  value: { marginTop: 4, color: colors.text, fontSize: 15, lineHeight: 22 },
  status: { alignSelf: "flex-start", marginTop: 15, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 999, backgroundColor: "#E4F0F8", color: colors.primary, fontSize: 13, fontWeight: "700" },
  demo: { backgroundColor: "#FFF0E9", color: "#713F30" },
  section: { marginTop: 22, color: colors.text, fontSize: 17, fontWeight: "700" },
  note: { marginTop: 12, color: colors.muted, fontSize: 13, lineHeight: 20 },
  error: { marginTop: 14, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  action: { minHeight: 48, justifyContent: "center", alignItems: "center", marginTop: 14, paddingHorizontal: 15, borderRadius: 12, backgroundColor: colors.primary },
  actionText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  secondary: { backgroundColor: "#E4F0F8" },
  secondaryText: { color: colors.primary, fontSize: 15, fontWeight: "700" },
  destructive: { backgroundColor: "#FFF0E9", borderWidth: 1, borderColor: "#E8C7B9" },
  destructiveText: { color: "#713F30", fontSize: 15, fontWeight: "700" },
  spacer: { height: 8 }
});
