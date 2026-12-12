import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 640, alignSelf: "center", paddingHorizontal: 20, paddingTop: 22, paddingBottom: 32 },
  title: { color: colors.text, fontSize: 26, lineHeight: 34, fontWeight: "700" },
  status: { marginTop: 14, padding: 15, borderRadius: 13, backgroundColor: "#E4F0F8", color: colors.text, fontSize: 15, lineHeight: 22, fontWeight: "700" },
  pending: { backgroundColor: "#FFF0E9", color: "#713F30" },
  section: { marginTop: 22, marginBottom: 8, color: colors.text, fontSize: 16, fontWeight: "700" },
  card: { padding: 14, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 13, backgroundColor: "#FFFFFF" },
  label: { marginTop: 8, color: colors.muted, fontSize: 12, fontWeight: "600" },
  value: { marginTop: 3, color: colors.text, fontSize: 14, lineHeight: 20 },
  note: { marginTop: 12, color: colors.muted, fontSize: 13, lineHeight: 19 },
  error: { marginTop: 15, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  action: { minHeight: 48, alignItems: "center", justifyContent: "center", marginTop: 14, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.primary },
  actionSecondary: { backgroundColor: "#E4F0F8" },
  actionText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700", textAlign: "center" },
  actionSecondaryText: { color: colors.primary, fontSize: 14, fontWeight: "700", textAlign: "center" },
  retry: { minHeight: 44, alignSelf: "flex-start", justifyContent: "center", marginTop: 4 },
  link: { color: colors.primary, fontSize: 14, fontWeight: "700" }
});
