import { Platform } from "react-native";
import * as NativeSecureStore from "expo-secure-store";

// Browser values intentionally remain in memory: refreshing the page signs out.
// Native builds use the operating system's secure credential store.
const browserSession = new Map<string, string>();

export async function getItemAsync(key: string) {
  return Platform.OS === "web" ? browserSession.get(key) ?? null : NativeSecureStore.getItemAsync(key);
}

export async function setItemAsync(key: string, value: string) {
  if (Platform.OS === "web") browserSession.set(key, value);
  else await NativeSecureStore.setItemAsync(key, value);
}

export async function deleteItemAsync(key: string) {
  if (Platform.OS === "web") browserSession.delete(key);
  else await NativeSecureStore.deleteItemAsync(key);
}
