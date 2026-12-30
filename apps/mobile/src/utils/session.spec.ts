import { ApiClientError } from "@vitalsgo/api-client";
import { beforeEach, expect, it, vi } from "vitest";

const store = vi.hoisted(() => new Map<string, string>());
const getMe = vi.hoisted(() => vi.fn());
vi.mock("./secure-storage", () => ({
  getItemAsync: async (key: string) => store.get(key) ?? null,
  deleteItemAsync: async (key: string) => void store.delete(key),
}));
vi.mock("./authenticated-api", () => ({ authenticatedApi: async () => ({ me: { get: getMe } }) }));

import { hasSavedSession, savedSessionHasEnded } from "./session";

const refused = (status: number) => Object.assign(Object.create(ApiClientError.prototype) as ApiClientError, { statusCode: status });

beforeEach(() => { store.clear(); store.set("vitalsgo.accessToken", "saved"); getMe.mockReset(); });

it("finds the saved sign-in when the app opens again", async () => {
  expect(await hasSavedSession()).toBe(true);
  store.clear();
  expect(await hasSavedSession()).toBe(false);
});

it("keeps the sign-in while the server accepts it", async () => {
  getMe.mockResolvedValue({});
  expect(await savedSessionHasEnded()).toBe(false);
  expect(store.size).toBe(1);
});

it.each([["no internet", new TypeError("Network request failed")], ["a server that is starting", refused(503)]])("keeps the sign-in with %s", async (_name, error) => {
  getMe.mockRejectedValue(error);
  expect(await savedSessionHasEnded()).toBe(false);
  expect(store.size).toBe(1);
});

it("forgets the sign-in only when the server has ended it", async () => {
  getMe.mockRejectedValue(refused(401));
  expect(await savedSessionHasEnded()).toBe(true);
  expect(store.size).toBe(0);
});
