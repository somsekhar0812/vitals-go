import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 680, alignSelf: "center", paddingHorizontal: 20, paddingTop: 18, paddingBottom: 32 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  back: { minWidth: 48, minHeight: 44, justifyContent: "center" },
  link: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  title: { flex: 1, color: colors.text, fontSize: 22, lineHeight: 30, fontWeight: "700" },
  hero: { marginTop: 14, padding: 17, borderRadius: 16, backgroundColor: "#E4F0F8" },
  name: { color: colors.text, fontSize: 22, lineHeight: 29, fontWeight: "700" },
  demo: { alignSelf: "flex-start", marginTop: 10, color: "#713F30", fontSize: 11, fontWeight: "700" },
  section: { marginTop: 22, marginBottom: 7, color: colors.text, fontSize: 16, fontWeight: "700" },
  body: { marginTop: 5, color: colors.muted, fontSize: 14, lineHeight: 20 },
  note: { marginTop: 8, color: colors.muted, fontSize: 13, lineHeight: 19 },
  disclosure: { marginTop: 12, padding: 12, borderRadius: 11, backgroundColor: "#FFF0E9", color: "#713F30", fontSize: 12, lineHeight: 18, fontWeight: "600" },
  choice: { marginTop: 8, padding: 14, borderRadius: 13, borderWidth: 1, borderColor: "#D5E3ED", backgroundColor: "#FFFFFF" },
  choiceName: { color: colors.text, fontSize: 15, fontWeight: "700" },
  choiceAction: { marginTop: 8, color: colors.primary, fontSize: 12, fontWeight: "700" },
  error: { marginTop: 16, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  retry: { minHeight: 44, alignSelf: "flex-start", justifyContent: "center" }
});
