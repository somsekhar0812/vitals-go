import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 680, alignSelf: "center", paddingHorizontal: 20, paddingTop: 18, paddingBottom: 30 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  back: { minWidth: 48, minHeight: 44, justifyContent: "center" },
  link: { color: colors.primary, fontSize: 15, fontWeight: "700" },
  title: { flex: 1, color: colors.text, fontSize: 24, lineHeight: 31, fontWeight: "700" },
  query: { marginTop: 7, color: colors.muted, fontSize: 14 },
  freshness: { marginTop: 10, color: colors.muted, fontSize: 12, lineHeight: 18 },
  unavailable: { marginTop: 18, padding: 16, borderRadius: 15, backgroundColor: "#FFF0E9", borderWidth: 1, borderColor: "#F0D8CC" },
  unavailableTitle: { color: colors.text, fontSize: 17, fontWeight: "700" },
  body: { marginTop: 6, color: colors.muted, fontSize: 13, lineHeight: 19 },
  note: { marginTop: 10, color: colors.muted, fontSize: 13, lineHeight: 19 },
  source: { marginTop: 15, color: colors.muted, fontSize: 12, fontWeight: "600" },
  section: { marginTop: 22, marginBottom: 10, color: colors.text, fontSize: 17, fontWeight: "700" },
  facility: { marginBottom: 10, padding: 15, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 15, backgroundColor: "#FFFFFF" },
  facilitySelected: { borderColor: colors.primary, backgroundColor: "#E4F0F8" },
  facilityName: { color: colors.text, fontSize: 16, fontWeight: "700" },
  selectHint: { marginTop: 8, color: colors.primary, fontSize: 12, fontWeight: "700" },
  preview: { marginTop: 6, padding: 15, borderRadius: 15, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D5E3ED" },
  previewAction: { minHeight: 44, alignSelf: "flex-start", justifyContent: "center", marginTop: 8 },
  previewActionText: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  empty: { marginTop: 14, padding: 16, borderRadius: 14, backgroundColor: "#FFFFFF", color: colors.muted, fontSize: 14, lineHeight: 21 },
  error: { marginTop: 16, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  retry: { minHeight: 46, alignSelf: "flex-start", justifyContent: "center" }
});
