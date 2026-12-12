import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: 18, paddingTop: 20, paddingBottom: 30 },
  title: { color: colors.text, fontSize: 25, lineHeight: 32, fontWeight: "700" },
  intro: { marginTop: 6, color: colors.muted, fontSize: 14, lineHeight: 21 },
  card: { marginTop: 18, padding: 16, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 15, backgroundColor: "#FFFFFF" },
  label: { marginTop: 10, color: colors.muted, fontSize: 12, fontWeight: "700", textTransform: "uppercase" },
  value: { marginTop: 4, color: colors.text, fontSize: 15, lineHeight: 22 },
  qrPlaceholder: { width: "100%", maxWidth: 230, aspectRatio: 1, alignSelf: "center", alignItems: "center", justifyContent: "center", marginTop: 22, borderRadius: 16, borderWidth: 2, borderStyle: "dashed", borderColor: colors.primary, backgroundColor: "#E4F0F8", padding: 20 },
  qrTitle: { color: colors.primary, fontSize: 18, lineHeight: 24, fontWeight: "800", textAlign: "center" },
  qrSubtitle: { marginTop: 8, color: colors.text, fontSize: 13, lineHeight: 19, textAlign: "center" },
  notice: { marginTop: 16, padding: 15, borderRadius: 14, backgroundColor: "#FFF0E9", color: "#713F30", fontSize: 14, lineHeight: 21, fontWeight: "600" },
  note: { marginTop: 12, color: colors.muted, fontSize: 13, lineHeight: 20 },
  error: { marginTop: 14, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  action: { minHeight: 48, justifyContent: "center", alignItems: "center", marginTop: 16, paddingHorizontal: 15, borderRadius: 12, backgroundColor: colors.primary },
  actionText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  secondary: { backgroundColor: "#E4F0F8" },
  secondaryText: { color: colors.primary, fontSize: 15, fontWeight: "700" }
});
