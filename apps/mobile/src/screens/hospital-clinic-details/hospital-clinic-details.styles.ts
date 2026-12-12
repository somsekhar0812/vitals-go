import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 680, alignSelf: "center", paddingHorizontal: 20, paddingTop: 18, paddingBottom: 32 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  back: { minWidth: 48, minHeight: 44, justifyContent: "center" },
  link: { color: colors.primary, fontSize: 15, fontWeight: "700" },
  title: { flex: 1, color: colors.text, fontSize: 24, lineHeight: 31, fontWeight: "700" },
  hero: { marginTop: 14, padding: 17, borderRadius: 16, backgroundColor: "#E4F0F8" },
  name: { color: colors.text, fontSize: 22, lineHeight: 29, fontWeight: "700" },
  verified: { alignSelf: "flex-start", marginTop: 10, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: "#FFFFFF", color: colors.primary, fontSize: 12, fontWeight: "700" },
  section: { marginTop: 22, marginBottom: 7, color: colors.text, fontSize: 16, fontWeight: "700" },
  body: { marginTop: 4, color: colors.muted, fontSize: 14, lineHeight: 20 },
  note: { marginTop: 7, color: colors.muted, fontSize: 13, lineHeight: 19 },
  action: { minHeight: 46, alignSelf: "flex-start", justifyContent: "center", marginTop: 8, paddingHorizontal: 16, borderRadius: 12, backgroundColor: colors.primary },
  actionText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  disclosure: { marginBottom: 8, color: "#713F30", fontSize: 12, lineHeight: 18, fontWeight: "600" },
  item: { marginTop: 6, padding: 13, borderRadius: 12, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D5E3ED" },
  itemTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
  source: { marginTop: 22, color: colors.muted, fontSize: 11, fontWeight: "700" },
  error: { marginTop: 17, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  retry: { minHeight: 46, alignSelf: "flex-start", justifyContent: "center" }
});
