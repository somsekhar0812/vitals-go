import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { authenticatedApi } from "./authenticated-api";

export type PushState = "on" | "not-asked" | "denied" | "unavailable";

/**
 * Tells the server where to send this phone's notifications. Asks for permission
 * only when the person chose to turn them on. Never throws: notifications are optional.
 */
export async function registerForPush(ask: boolean): Promise<PushState> {
  if (Platform.OS !== "android" && Platform.OS !== "ios") return "unavailable";
  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("updates", { name: "Appointment and support updates", importance: Notifications.AndroidImportance.HIGH });
    }
    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted && ask) permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return permission.canAskAgain ? "not-asked" : "denied";
    const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId;
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    await (await authenticatedApi()).notifications.registerDevice(data);
    return "on";
  } catch {
    // For example, a build without the Google notification file, or no internet.
    return "unavailable";
  }
}

export const pushMessage: Record<PushState, string> = {
  on: "This phone will get notifications while you are signed in.",
  "not-asked": "Notifications are off on this phone.",
  denied: "Notifications are blocked. Turn them on for VitalsGo in your phone’s settings.",
  unavailable: "Phone notifications are not available right now. Updates still appear here and by email.",
};
