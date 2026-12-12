import { StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";

export function Screen({ title, description }: { title: string; description?: string }) {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24, backgroundColor: colors.background },
  title: { color: colors.text, fontSize: 28, fontWeight: "700" },
  description: { color: colors.muted, fontSize: 16, lineHeight: 24, marginTop: 12 }
});
