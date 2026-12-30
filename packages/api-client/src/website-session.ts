/**
 * Remembers on a website only that someone signed in. The sign-in key itself is
 * in a cookie that page scripts cannot read.
 */
const FLAG = "vitalsgo.signedIn";
/** Where websites kept the key before cookies. It is moved out as soon as possible. */
const OLD_KEY = "vitalsgo.accessToken";

const store = () => (globalThis as { localStorage?: Pick<Storage, "getItem" | "setItem" | "removeItem"> }).localStorage;

export const websiteSession = {
  exists: (): boolean => Boolean(store()?.getItem(FLAG) || store()?.getItem(OLD_KEY)),
  remember: (): void => {
    store()?.setItem(FLAG, "1");
    store()?.removeItem(OLD_KEY);
  },
  forget: (): void => {
    store()?.removeItem(FLAG);
    store()?.removeItem(OLD_KEY);
  },
  /** Still used until the move below has worked, so nobody is signed out by the update. */
  oldKey: (): string | undefined => store()?.getItem(OLD_KEY) ?? undefined,
  /** Swaps a key saved by an older version for the cookie. Safe to call every time a page opens. */
  async upgrade(api: { auth: { moveToCookie: () => Promise<unknown> } }): Promise<void> {
    if (!store()?.getItem(OLD_KEY)) return;
    try {
      await api.auth.moveToCookie();
      websiteSession.remember();
    } catch {
      // The next page load tries again.
    }
  },
};
