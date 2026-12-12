import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 640, alignSelf: "center", paddingHorizontal: 20, paddingTop: 22, paddingBottom: 28 },
  title: { color: colors.text, fontSize: 28, lineHeight: 36, fontWeight: "700" },
  intro: { marginTop: 8, marginBottom: 18, color: colors.muted, fontSize: 15, lineHeight: 22 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  input: { flex: 1, minWidth: 0, minHeight: 52, paddingHorizontal: 14, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 13, backgroundColor: "#FFFFFF", color: colors.text, fontSize: 16 },
  clear: { position: "absolute", right: 82, minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  clearText: { color: colors.muted, fontSize: 22 },
  submit: { minHeight: 52, justifyContent: "center", paddingHorizontal: 15, borderRadius: 13, backgroundColor: colors.primary },
  submitText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  hint: { marginTop: 8, color: colors.muted, fontSize: 13, lineHeight: 19 },
  section: { marginTop: 24 },
  sectionTitle: { marginBottom: 10, color: colors.text, fontSize: 16, fontWeight: "700" },
  chipList: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 42, justifyContent: "center", paddingHorizontal: 13, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 999, backgroundColor: "#FFFFFF" },
  chipText: { color: colors.text, fontSize: 14, fontWeight: "500" },
  error: { marginTop: 12, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  loading: { marginTop: 13, color: colors.muted, fontSize: 14 },
  retry: { minHeight: 44, alignSelf: "flex-start", justifyContent: "center", marginTop: 4, paddingHorizontal: 2 },
  retryText: { color: colors.primary, fontSize: 14, fontWeight: "700" }
});
