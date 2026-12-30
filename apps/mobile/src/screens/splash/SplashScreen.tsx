import { useEffect } from "react";
import { router } from "expo-router";
import { SafeAreaView, StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";
import { BrandLogo } from "@/components/BrandLogo";
import { registerForPush } from "@/utils/push";
import { hasSavedSession, savedSessionHasEnded } from "@/utils/session";

export function SplashScreen() {
  useEffect(() => {
    let open = true;
    const pause = new Promise((resolve) => setTimeout(resolve, 1000));
    void Promise.all([hasSavedSession(), pause]).then(async ([signedIn]) => {
      if (!open) return;
      if (!signedIn) { router.replace("/welcome"); return; }
      // Open straight away; the server may need a minute to wake up.
      router.replace("/(tabs)/home");
      if (await savedSessionHasEnded()) router.replace("/sign-in");
      else void registerForPush(false);
    });
    return () => { open = false; };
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
