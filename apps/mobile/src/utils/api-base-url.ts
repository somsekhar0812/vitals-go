import Constants from "expo-constants";
import { resolveApiBaseUrl } from "./api-base-url.logic";

declare const process: { env: { EXPO_PUBLIC_API_URL?: string } };

export function apiBaseUrl(): string | undefined {
  return resolveApiBaseUrl(process.env.EXPO_PUBLIC_API_URL, Constants.expoConfig?.hostUri, typeof window !== "undefined");
}
