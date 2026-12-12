import { StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: "100%", maxWidth: 680, alignSelf: "center", paddingHorizontal: 20, paddingTop: 18, paddingBottom: 32 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  back: { minWidth: 48, minHeight: 44, justifyContent: "center" },
  link: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  title: { flex: 1, color: colors.text, fontSize: 24, lineHeight: 31, fontWeight: "700" },
  hero: { marginTop: 14, padding: 17, borderRadius: 16, backgroundColor: "#E4F0F8" },
  name: { color: colors.text, fontSize: 22, lineHeight: 29, fontWeight: "700" },
  specialty: { marginTop: 6, color: colors.primary, fontSize: 15, fontWeight: "600" },
  demo: { alignSelf: "flex-start", marginTop: 12, color: "#713F30", fontSize: 11, fontWeight: "700" },
  verified: { alignSelf: "flex-start", marginTop: 8, color: colors.primary, fontSize: 12, fontWeight: "700" },
  section: { marginTop: 22, marginBottom: 7, color: colors.text, fontSize: 16, fontWeight: "700" },
  body: { marginTop: 4, color: colors.muted, fontSize: 14, lineHeight: 20 },
  note: { marginTop: 10, color: colors.muted, fontSize: 13, lineHeight: 19 },
  facility: { marginTop: 5, padding: 14, borderRadius: 13, borderWidth: 1, borderColor: "#D5E3ED", backgroundColor: "#FFFFFF" },
  facilityName: { color: colors.text, fontSize: 15, fontWeight: "700" },
  primaryAction: { minHeight: 50, alignItems: "center", justifyContent: "center", marginTop: 12, paddingHorizontal: 14, borderRadius: 13, backgroundColor: colors.primary },
  primaryText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700", textAlign: "center" },
  dateList: { gap: 8, paddingVertical: 12 },
  dateChip: { minHeight: 42, justifyContent: "center", paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: "#D5E3ED", backgroundColor: "#FFFFFF" },
  dateChipSelected: { borderColor: colors.primary, backgroundColor: "#E4F0F8" },
  dateText: { color: colors.text, fontSize: 13, fontWeight: "600" },
  dateTextSelected: { color: colors.primary },
  slot: { marginTop: 8, padding: 13, borderRadius: 12, borderWidth: 1, borderColor: "#D5E3ED", backgroundColor: "#FFFFFF" },
  slotTime: { color: colors.text, fontSize: 15, fontWeight: "700" },
  slotMeta: { marginTop: 4, color: colors.muted, fontSize: 12, lineHeight: 18 },
  disclosure: { marginTop: 14, color: colors.muted, fontSize: 12, lineHeight: 18 },
  error: { marginTop: 16, color: "#9B2C25", fontSize: 14, lineHeight: 20 },
  retry: { minHeight: 44, alignSelf: "flex-start", justifyContent: "center" }
});
