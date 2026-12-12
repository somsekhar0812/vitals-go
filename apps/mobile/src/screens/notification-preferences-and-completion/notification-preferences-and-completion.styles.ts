import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 520, alignSelf: "center", paddingHorizontal: 22, paddingTop: 22, paddingBottom: 24 },
  title: { color: colors.text, fontSize: 28, lineHeight: 36, fontWeight: "700" },
  intro: { marginTop: 9, marginBottom: 22, color: colors.muted, fontSize: 15, lineHeight: 23 },
  categoryList: { gap: 10 },
  category: { padding: 15, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 15, backgroundColor: "#FFFFFF" },
  categoryTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
  categoryDescription: { marginTop: 5, color: colors.muted, fontSize: 14, lineHeight: 21 },
  permission: { marginTop: 18, padding: 15, borderRadius: 15, backgroundColor: "#E4F0F8" },
  permissionTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
  permissionText: { marginTop: 5, color: colors.muted, fontSize: 13, lineHeight: 20 },
  status: { marginTop: 12, color: colors.muted, fontSize: 14, lineHeight: 20 },
  error: { marginTop: 12, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  footer: { marginTop: "auto", paddingTop: 22, gap: 8 },
  primary: { minHeight: 54, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: colors.primary },
  pressed: { opacity: 0.82 },
  primaryText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  secondary: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  secondaryText: { color: colors.primary, fontSize: 15, fontWeight: "700" }
});
