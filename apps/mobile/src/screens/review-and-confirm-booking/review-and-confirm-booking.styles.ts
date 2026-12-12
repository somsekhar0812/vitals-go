import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 640, alignSelf: "center", paddingHorizontal: 20, paddingTop: 18, paddingBottom: 32 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  back: { minWidth: 48, minHeight: 44, justifyContent: "center" },
  link: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  title: { flex: 1, color: colors.text, fontSize: 23, lineHeight: 30, fontWeight: "700" },
  intro: { marginTop: 8, color: colors.muted, fontSize: 14, lineHeight: 21 },
  section: { marginTop: 21, marginBottom: 7, color: colors.text, fontSize: 16, fontWeight: "700" },
  card: { marginTop: 6, padding: 14, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 13, backgroundColor: "#FFFFFF" },
  label: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  value: { marginTop: 4, color: colors.text, fontSize: 14, lineHeight: 20 },
  divider: { height: 1, marginVertical: 11, backgroundColor: "#E7EFF5" },
  note: { marginTop: 10, color: colors.muted, fontSize: 13, lineHeight: 19 },
  pending: { marginTop: 12, padding: 13, borderRadius: 12, backgroundColor: "#FFF0E9", color: "#713F30", fontSize: 13, lineHeight: 19, fontWeight: "600" },
  error: { marginTop: 14, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  retry: { minHeight: 44, alignSelf: "flex-start", justifyContent: "center", marginTop: 3 },
  action: { minHeight: 50, alignItems: "center", justifyContent: "center", marginTop: 20, paddingHorizontal: 14, borderRadius: 13, backgroundColor: colors.primary },
  actionDisabled: { opacity: 0.55 },
  actionText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700", textAlign: "center" }
});
