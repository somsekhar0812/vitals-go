import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: 20, paddingTop: 18, paddingBottom: 30 },
  back: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start", paddingRight: 12 },
  backText: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  title: { marginTop: 8, color: colors.text, fontSize: 26, lineHeight: 34, fontWeight: "700" },
  intro: { marginTop: 7, color: colors.muted, fontSize: 14, lineHeight: 21 },
  section: { marginTop: 22, color: colors.text, fontSize: 17, fontWeight: "700" },
  status: { marginTop: 10, color: colors.muted, fontSize: 13, lineHeight: 20 },
  error: { marginTop: 14, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  action: { minHeight: 48, justifyContent: "center", alignItems: "center", alignSelf: "flex-start", marginTop: 12, paddingHorizontal: 15, borderRadius: 12, backgroundColor: colors.primary },
  actionText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  card: { marginTop: 10, padding: 15, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 14, backgroundColor: "#FFFFFF" },
  category: { minHeight: 64, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, borderBottomWidth: 1, borderBottomColor: "#E7EFF5" },
  categoryCopy: { flex: 1, minWidth: 0, paddingVertical: 10 },
  categoryTitle: { color: colors.text, fontSize: 14, fontWeight: "600" },
  categoryDescription: { marginTop: 3, color: colors.muted, fontSize: 12, lineHeight: 18 },
  notice: { marginTop: 10, padding: 13, borderRadius: 12, backgroundColor: "#E4F0F8", color: colors.text, fontSize: 13, lineHeight: 20 },
  item: { marginTop: 10, padding: 15, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 14, backgroundColor: "#FFFFFF" },
  itemType: { color: colors.primary, fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  itemTitle: { marginTop: 5, color: colors.text, fontSize: 15, fontWeight: "700" },
  itemBody: { marginTop: 5, color: colors.text, fontSize: 14, lineHeight: 21 },
  itemMeta: { marginTop: 8, color: colors.muted, fontSize: 12, lineHeight: 18 },
  empty: { marginTop: 10, padding: 16, borderRadius: 14, backgroundColor: "#FFFFFF", color: colors.muted, fontSize: 14, lineHeight: 21 },
  secondary: { backgroundColor: "#E4F0F8" },
  secondaryText: { color: colors.primary, fontSize: 14, fontWeight: "700" }
});
