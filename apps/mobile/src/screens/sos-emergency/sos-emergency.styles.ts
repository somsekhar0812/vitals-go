import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 680, alignSelf: "center", paddingHorizontal: 20, paddingTop: 18, paddingBottom: 30 },
  back: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start", paddingRight: 12 },
  backText: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  title: { marginTop: 8, color: colors.text, fontSize: 26, lineHeight: 34, fontWeight: "700" },
  intro: { marginTop: 7, color: colors.muted, fontSize: 14, lineHeight: 21 },
  emergency: { marginTop: 18, padding: 16, borderWidth: 1, borderColor: "#E9D2C6", borderRadius: 15, backgroundColor: "#FFF0E9" },
  emergencyTitle: { color: "#713F30", fontSize: 17, fontWeight: "700" },
  emergencyCopy: { marginTop: 7, color: "#713F30", fontSize: 14, lineHeight: 21 },
  section: { marginTop: 22, color: colors.text, fontSize: 17, fontWeight: "700" },
  card: { marginTop: 10, padding: 15, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 14, backgroundColor: "#FFFFFF" },
  label: { marginTop: 8, color: colors.muted, fontSize: 12, fontWeight: "700", textTransform: "uppercase" },
  value: { marginTop: 4, color: colors.text, fontSize: 15, lineHeight: 22 },
  note: { marginTop: 10, color: colors.muted, fontSize: 13, lineHeight: 20 },
  action: { minHeight: 48, justifyContent: "center", alignItems: "center", marginTop: 14, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.primary },
  actionText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  secondary: { backgroundColor: "#E4F0F8" },
  secondaryText: { color: colors.primary, fontSize: 15, fontWeight: "700" },
  error: { marginTop: 14, color: "#9B2C25", fontSize: 14, lineHeight: 20 }
});
