export const DEFAULT_PRODUCTION_WEBSOCKET_URL = "wss://web-cli-terminal.ably.com";
export const DEFAULT_DEVELOPMENT_WEBSOCKET_URL =
  "wss://web-cli-terminal.ably-dev.com";

export function isProductionEnvironment(
  isProd: boolean,
  hostname: string,
): boolean {
  const normalizedHost = hostname.toLowerCase();
  const isLocalHost =
    normalizedHost === "localhost" ||
    normalizedHost === "127.0.0.1" ||
    normalizedHost === "::1" ||
    normalizedHost === "[::1]";
  return isProd && !isLocalHost;
}

export interface ResolveWebSocketUrlOptions {
  search: string;
  hostname: string;
  isProd: boolean;
  isCIMode: boolean;
  onStripServerUrl?: () => void;
}

export function resolveWebSocketUrl({
  search,
  hostname,
  isProd,
  isCIMode,
  onStripServerUrl,
}: ResolveWebSocketUrlOptions): string {
  const defaultUrl = isCIMode
    ? DEFAULT_DEVELOPMENT_WEBSOCKET_URL
    : DEFAULT_PRODUCTION_WEBSOCKET_URL;
  const urlParams = new URLSearchParams(search);
  const serverParam = urlParams.get("serverUrl");

  if (!serverParam) {
    return defaultUrl;
  }

  if (isProductionEnvironment(isProd, hostname)) {
    console.error(
      "[App] Security Warning: serverUrl query parameter is not allowed in production.",
    );
    onStripServerUrl?.();
    return defaultUrl;
  }

  try {
    const parsed = new URL(serverParam);
    if (parsed.protocol !== "ws:" && parsed.protocol !== "wss:") {
      console.error(
        `[App] Security Warning: Invalid serverUrl protocol "${parsed.protocol}". Expected ws: or wss:.`,
      );
      return defaultUrl;
    }
  } catch {
    console.error(`[App] Security Warning: Invalid serverUrl "${serverParam}".`);
    return defaultUrl;
  }

  console.log(`[App.tsx] Found serverUrl param: ${serverParam}`);
  return serverParam;
}
