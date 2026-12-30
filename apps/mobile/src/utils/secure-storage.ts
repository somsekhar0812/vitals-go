import { Platform } from "react-native";
import * as NativeSecureStore from "expo-secure-store";

// Phones use the operating system's secure credential store. The browser version
// keeps values in local storage, as the VitalsGo website does, so refreshing the
// page does not sign anyone out.
const browserStore = () => (typeof window === "undefined" ? null : window.localStorage);

export async function getItemAsync(key: string) {
  return Platform.OS === "web" ? browserStore()?.getItem(key) ?? null : NativeSecureStore.getItemAsync(key);
}

export async function setItemAsync(key: string, value: string) {
  if (Platform.OS === "web") browserStore()?.setItem(key, value);
  else await NativeSecureStore.setItemAsync(key, value);
}

export async function deleteItemAsync(key: string) {
  if (Platform.OS === "web") browserStore()?.removeItem(key);
  else await NativeSecureStore.deleteItemAsync(key);
}
