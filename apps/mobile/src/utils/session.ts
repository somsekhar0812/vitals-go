import { ApiClientError } from "@vitalsgo/api-client";
import { authenticatedApi } from "./authenticated-api";
import * as SecureStore from "./secure-storage";

const accessTokenKey = "vitalsgo.accessToken";

/** True when this phone has a saved sign-in. The password itself is never saved. */
export async function hasSavedSession(): Promise<boolean> {
  return Boolean(await SecureStore.getItemAsync(accessTokenKey).catch(() => null));
}

/**
 * Asks the server whether the saved sign-in still works, and forgets it only when
 * the server says it has ended. No internet, or a server that is still waking up,
 * must never sign anyone out.
 */
export async function savedSessionHasEnded(): Promise<boolean> {
  try {
    await (await authenticatedApi()).me.get();
    return false;
  } catch (error) {
    if (!(error instanceof ApiClientError) || error.statusCode !== 401) return false;
    await SecureStore.deleteItemAsync(accessTokenKey);
    return true;
  }
}
