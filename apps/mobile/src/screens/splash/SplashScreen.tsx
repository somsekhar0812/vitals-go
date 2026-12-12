import { useEffect } from "react";
import { router } from "expo-router";
import { SafeAreaView, StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";
import { BrandLogo } from "@/components/BrandLogo";

export function SplashScreen() {
  useEffect(() => {
    const timer = setTimeout(() => router.replace("/welcome"), 1000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <BrandLogo size={42} />
        <Text style={styles.tagline}>Healthcare, wherever your journey takes you.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  tagline: {
    maxWidth: 300,
    marginTop: 10,
    color: colors.muted,
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center"
  }
});
