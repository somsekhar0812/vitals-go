import { Alert, Platform } from "react-native";

/** Alert buttons do nothing in a browser, so the web build asks with the browser's own box. */
export function confirmAction(title: string, message: string, action: string, onConfirm: () => void): void {
  if (Platform.OS === "web") {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    { text: action, style: "destructive", onPress: onConfirm },
  ]);
}
