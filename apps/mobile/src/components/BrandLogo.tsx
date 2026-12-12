import { Text, View } from "react-native";
import { colors } from "@/theme/colors";

export function BrandLogo({ size = 30 }: { size?: number }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="VitalsGo" style={{ flexDirection: "row", alignItems: "baseline" }}>
      <Text style={{ color: colors.primary, fontSize: size, lineHeight: size * 1.12, fontWeight: "600", letterSpacing: -size * 0.035 }}>Vitals</Text>
      <Text style={{ color: colors.secondary, fontSize: size, lineHeight: size * 1.12, fontWeight: "600", letterSpacing: -size * 0.035 }}>Go</Text>
      <Text style={{ color: colors.accent, fontSize: size, lineHeight: size * 1.12, fontWeight: "800" }}>.</Text>
    </View>
  );
}
