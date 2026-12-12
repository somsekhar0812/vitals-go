import { router } from "expo-router";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { connectionExplanation, connectionStatus, continueRoute } from "./content";
import { styles } from "./government-health-connection.styles";

export function GovernmentHealthConnectionScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}>
          <Text style={styles.link}>‹  Back</Text>
        </Pressable>

        <View style={styles.body}>
          <Text style={styles.eyebrow}>OPTIONAL · NOT AVAILABLE YET</Text>
          <Text accessibilityRole="header" style={styles.title}>Government health connection</Text>
          <Text style={styles.description}>{connectionExplanation}</Text>
          <View style={styles.statusCard}>
            <Text style={styles.statusTitle}>{connectionStatus}</Text>
            <Text style={styles.statusCopy}>You can continue using VitalsGo without connecting. No ABHA number is requested, and no connection has been made.</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Continue without connecting"
            onPress={() => router.replace(continueRoute)}
            style={({ pressed }) => [styles.button, pressed && { opacity: 0.82 }]}
          >
            <Text style={styles.buttonText}>Continue without connecting</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
