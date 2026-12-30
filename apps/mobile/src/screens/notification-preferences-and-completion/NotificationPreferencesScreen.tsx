import { useState } from "react";
import { router } from "expo-router";
import { Platform, Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { registerForPush } from "@/utils/push";
import { completionRoute, notificationCategories, supportsOsNotifications } from "./notification-preferences";
import { styles } from "./notification-preferences-and-completion.styles";

type PermissionState = "idle" | "requesting" | "granted" | "denied" | "unavailable" | "error";

export function NotificationPreferencesScreen() {
  const supported = supportsOsNotifications(Platform.OS);
  const [permission, setPermission] = useState<PermissionState>(supported ? "idle" : "unavailable");

  const requestPermission = async () => {
    if (!supported || permission === "requesting") return;
    setPermission("requesting");
    try {
      const result = await registerForPush(true);
      setPermission(result === "on" ? "granted" : result === "unavailable" ? "error" : "denied");
    } catch {
      setPermission("error");
    }
  };

  const finish = () => router.replace(completionRoute);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>Stay up to date</Text>
        <Text style={styles.intro}>
          Notifications are optional. If enabled, they may help you keep track of care and journey activity.
        </Text>

        <View style={styles.categoryList}>
          {notificationCategories.map(({ title, description }) => (
            <View key={title} style={styles.category}>
              <Text style={styles.categoryTitle}>{title}</Text>
              <Text style={styles.categoryDescription}>{description}</Text>
            </View>
          ))}
        </View>

        <View style={styles.permission}>
          <Text style={styles.permissionTitle}>Your choice, on your device</Text>
          <Text style={styles.permissionText}>
            We’ll ask your operating system only if you tap “Enable notifications.” You can skip this step and continue using the app.
          </Text>
        </View>

        {permission === "granted" ? (
          <Text accessibilityRole="text" style={styles.status}>This phone will get notifications while you are signed in.</Text>
        ) : null}
        {permission === "denied" ? (
          <Text accessibilityRole="text" style={styles.status}>Permission was not granted. VitalsGo remains available; you can change this later in device settings.</Text>
        ) : null}
        {permission === "unavailable" ? (
          <Text accessibilityRole="text" style={styles.status}>OS notifications are not supported on this platform. You can still continue.</Text>
        ) : null}
        {permission === "error" ? (
          <Text accessibilityRole="alert" style={styles.error}>Phone notifications are not available right now. You can continue; updates still appear in the app and by email.</Text>
        ) : null}

        <View style={styles.footer}>
          {supported && permission !== "granted" && permission !== "denied" ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={permission === "requesting" ? "Requesting notification permission" : "Enable notifications"}
              accessibilityState={{ disabled: permission === "requesting" }}
              disabled={permission === "requesting"}
              onPress={() => void requestPermission()}
              style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
            >
              <Text style={styles.primaryText}>{permission === "requesting" ? "Requesting…" : permission === "error" ? "Try permission again" : "Enable notifications"}</Text>
            </Pressable>
          ) : null}
          <Pressable accessibilityRole="button" onPress={finish} style={styles.secondary}>
            <Text style={styles.secondaryText}>Not now</Text>
          </Pressable>
          {(permission === "granted" || permission === "denied" || permission === "unavailable") ? (
            <Pressable accessibilityRole="button" onPress={finish} style={styles.primary}>
              <Text style={styles.primaryText}>Continue</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
