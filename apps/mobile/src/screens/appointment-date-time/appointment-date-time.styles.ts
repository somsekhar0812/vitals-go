import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 680, alignSelf: "center", paddingHorizontal: 20, paddingTop: 18, paddingBottom: 32 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  back: { minWidth: 48, minHeight: 44, justifyContent: "center" },
  link: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  title: { flex: 1, color: colors.text, fontSize: 23, lineHeight: 30, fontWeight: "700" },
  doctor: { marginTop: 18, padding: 16, borderRadius: 15, backgroundColor: "#E4F0F8" },
  doctorName: { color: colors.text, fontSize: 18, fontWeight: "700" },
  doctorMeta: { marginTop: 5, color: colors.muted, fontSize: 13, lineHeight: 19 },
  section: { marginTop: 22, marginBottom: 7, color: colors.text, fontSize: 16, fontWeight: "700" },
  dates: { gap: 8, paddingVertical: 10 },
  date: { minHeight: 44, justifyContent: "center", paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: "#D5E3ED", backgroundColor: "#FFFFFF" },
  dateSelected: { borderColor: colors.primary, backgroundColor: "#E4F0F8" },
  dateText: { color: colors.text, fontSize: 13, fontWeight: "600" },
  dateTextSelected: { color: colors.primary },
  slot: { minHeight: 58, justifyContent: "center", marginTop: 8, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 12, borderWidth: 1, borderColor: "#D5E3ED", backgroundColor: "#FFFFFF" },
  slotSelected: { borderColor: colors.primary, backgroundColor: "#E4F0F8" },
  slotDisabled: { opacity: 0.5 },
  slotTime: { color: colors.text, fontSize: 15, fontWeight: "700" },
  slotMeta: { marginTop: 4, color: colors.muted, fontSize: 12, lineHeight: 17 },
  note: { marginTop: 9, color: colors.muted, fontSize: 13, lineHeight: 19 },
  disclosure: { marginTop: 14, padding: 13, borderRadius: 12, backgroundColor: "#FFF0E9", color: "#713F30", fontSize: 13, lineHeight: 19 },
  action: { minHeight: 48, justifyContent: "center", alignItems: "center", marginTop: 13, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.primary },
  actionDisabled: { opacity: 0.55 },
  actionText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700", textAlign: "center" },
  error: { marginTop: 14, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  retry: { minHeight: 44, alignSelf: "flex-start", justifyContent: "center" }
});
