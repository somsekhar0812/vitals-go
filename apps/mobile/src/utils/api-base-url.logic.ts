export function resolveApiBaseUrl(configuredValue: string | undefined, hostUri: string | undefined, isWeb: boolean): string | undefined {
  const configured = configuredValue?.trim();
  if (!configured) return undefined;
  if (isWeb || !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configured)) return configured;

  const host = hostUri?.split(":")[0];
  return host ? configured.replace(/localhost|127\.0\.0\.1/i, host) : configured;
}
