import { apiBaseUrl } from "@/utils/api-base-url";
import { createApiClient } from "@vitalsgo/api-client";
import { registerForPush } from "@/utils/push";
import * as SecureStore from "@/utils/secure-storage";


const accessTokenKey = "vitalsgo.accessToken";

export type AccountSession = { accessToken: string; expiresAt: string };

export function accountApi() {
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error("Account access is unavailable because the API URL is not configured.");
  return createApiClient({ baseUrl });
}

export async function registerAccount(input: { fullName: string; email: string; password: string }) {
  const session = await accountApi().auth.register<AccountSession>(input);
  await saveSession(session);
}

export async function signIn(input: { email: string; password: string; code?: string }) {
  const session = await accountApi().auth.login<AccountSession>(input);
  await saveSession(session);
}

async function saveSession(session: AccountSession) {
  if (typeof session.accessToken !== "string" || !session.accessToken) {
    throw new Error("The server did not return a valid session. Please try again.");
  }
  await SecureStore.setItemAsync(accessTokenKey, session.accessToken);
  void registerForPush(false);
}
