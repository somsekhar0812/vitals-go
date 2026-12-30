import { useEffect } from "react";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { router, Stack } from "expo-router";

if (Platform.OS !== "web") {
  // Show an update even when VitalsGo is already open.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS === "web") return;
    const tapped = Notifications.addNotificationResponseReceivedListener(() => router.push("/notifications"));
    return () => tapped.remove();
  }, []);
  return <Stack screenOptions={{ headerShown: false }} />;
}
