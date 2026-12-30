import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";

export function Choices<T extends string | number>({ label, options, value, onChange, disabled = false }: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.group}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.row}>{options.map((option) => {
      const selected = option.value === value;
      return <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ checked: selected, disabled }} disabled={disabled} onPress={() => onChange(option.value)} style={[styles.choice, selected && styles.selected]}>
        <Text style={[styles.text, selected && styles.selectedText]}>{option.label}</Text>
      </Pressable>;
    })}</View>
  </View>;
}

const styles = StyleSheet.create({
  group: { marginTop: 18 },
  label: { color: colors.text, fontSize: 14, fontWeight: "700" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  choice: { minHeight: 44, justifyContent: "center", paddingHorizontal: 14, borderWidth: 1, borderColor: "#D5E3ED", borderRadius: 12, backgroundColor: "#FFFFFF" },
  selected: { borderColor: colors.primary, backgroundColor: colors.primary },
  text: { color: colors.text, fontSize: 14 },
  selectedText: { color: "#FFFFFF", fontWeight: "700" },
});
