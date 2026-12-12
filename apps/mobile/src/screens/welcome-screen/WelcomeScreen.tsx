import { router } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { BrandLogo } from "@/components/BrandLogo";
import { colors } from "@/theme/colors";

export function WelcomeScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.brandRow}>
          <BrandLogo size={28} />
        </View>

        <View style={styles.hero}>
          <Text accessibilityRole="header" style={styles.title}>Care that travels with you.</Text>
          <Text style={styles.description}>
            Find care, organize your health details, and plan the journey around them—all in one place.
          </Text>
        </View>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/sign-up")}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
          >
            <Text style={styles.primaryLabel}>Get Started</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/sign-in")}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
          >
            <Text style={styles.secondaryLabel}>Sign In</Text>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Skip sign in and continue to Home"
          onPress={() => router.replace("/(tabs)/home")}
          style={styles.skipButton}
        >
          <Text style={styles.skipLabel}>Skip login for now</Text>
        </Pressable>

        <View accessibilityRole="text" style={styles.trust}>
          <Text style={styles.trustTitle}>Your health information deserves care.</Text>
          <Text style={styles.trustCopy}>
            Your medical records stay private and are shared only with your permission. VitalsGo does not claim government certification or integration.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: "space-between", paddingHorizontal: 26, paddingTop: 24, paddingBottom: 20 },
  brandRow: { flexDirection: "row", alignItems: "center" },
  hero: { width: "100%", maxWidth: 430, alignSelf: "center", paddingVertical: 38 },
  title: { maxWidth: 340, color: colors.text, fontSize: 38, lineHeight: 45, fontWeight: "700", letterSpacing: -0.5 },
  description: { maxWidth: 340, marginTop: 16, color: colors.muted, fontSize: 17, lineHeight: 26 },
  actions: { width: "100%", maxWidth: 430, alignSelf: "center", gap: 12 },
  primaryButton: { minHeight: 54, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: colors.primary },
  primaryLabel: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  secondaryButton: { minHeight: 54, alignItems: "center", justifyContent: "center", borderRadius: 14, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.background },
  secondaryLabel: { color: colors.primary, fontSize: 16, fontWeight: "700" },
  skipButton: { minHeight: 48, marginTop: 8, alignItems: "center", justifyContent: "center" },
  skipLabel: { color: colors.primary, fontSize: 15, fontWeight: "600", textDecorationLine: "underline" },
  pressed: { opacity: 0.82 },
  trust: { width: "100%", maxWidth: 430, alignSelf: "center", marginTop: 22, padding: 16, borderRadius: 16, backgroundColor: "#E4F0F8" },
  trustTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
  trustCopy: { marginTop: 6, color: colors.muted, fontSize: 13, lineHeight: 19 }
});
