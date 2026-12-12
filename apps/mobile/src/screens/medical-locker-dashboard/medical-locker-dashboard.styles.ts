import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: 18, paddingTop: 20, paddingBottom: 30 },
  title: { color: colors.text, fontSize: 25, lineHeight: 32, fontWeight: "700" },
  intro: { marginTop: 6, color: colors.muted, fontSize: 14, lineHeight: 21 },
  countCard: { marginTop: 18, padding: 17, borderRadius: 16, backgroundColor: "#E4F0F8" },
  countLabel: { color: colors.muted, fontSize: 13, fontWeight: "600" },
  count: { marginTop: 4, color: colors.text, fontSize: 28, fontWeight: "700" },
  section: { marginTop: 22, color: colors.text, fontSize: 17, fontWeight: "700" },
  category: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8, paddingHorizontal: 14, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 12, backgroundColor: "#FFFFFF" },
  categoryLabel: { color: colors.text, fontSize: 14, fontWeight: "600" },
  categoryCount: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  empty: { marginTop: 18, padding: 17, borderRadius: 15, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D5E3ED" },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
  note: { marginTop: 10, color: colors.muted, fontSize: 13, lineHeight: 20 },
  demo: { marginTop: 12, color: "#713F30", fontSize: 12, fontWeight: "700" },
  error: { marginTop: 14, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  action: { minHeight: 48, justifyContent: "center", alignItems: "center", marginTop: 16, paddingHorizontal: 15, borderRadius: 12, backgroundColor: colors.primary },
  actionText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  secondary: { backgroundColor: "#E4F0F8" },
  secondaryText: { color: colors.primary, fontSize: 15, fontWeight: "700" },
  disabled: { opacity: 0.55 }
});
