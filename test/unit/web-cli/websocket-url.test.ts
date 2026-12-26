import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_DEVELOPMENT_WEBSOCKET_URL,
  DEFAULT_PRODUCTION_WEBSOCKET_URL,
  isProductionEnvironment,
  resolveWebSocketUrl,
} from "../../../examples/web-cli/src/lib/websocket-url.js";

describe("isProductionEnvironment", () => {
  it("returns true for production builds on non-localhost hostnames", () => {
    expect(isProductionEnvironment(true, "cli-web-cli.vercel.app")).toBe(true);
    expect(isProductionEnvironment(true, "ably.com")).toBe(true);
  });

  it("returns false for localhost and loopback addresses", () => {
    expect(isProductionEnvironment(true, "localhost")).toBe(false);
    expect(isProductionEnvironment(true, "127.0.0.1")).toBe(false);
    expect(isProductionEnvironment(true, "::1")).toBe(false);
    expect(isProductionEnvironment(true, "[::1]")).toBe(false);
  });

  it("does not treat hostnames containing localhost as a substring as local", () => {
    expect(isProductionEnvironment(true, "localhost.attacker.example")).toBe(
      true,
    );
    expect(isProductionEnvironment(true, "127.0.0.1.attacker.example")).toBe(
      true,
    );
  });

  it("returns false for non-production builds", () => {
    expect(isProductionEnvironment(false, "cli-web-cli.vercel.app")).toBe(
      false,
    );
  });
});

describe("resolveWebSocketUrl", () => {
  it("ignores and strips ?serverUrl= in production builds", () => {
    const onStripServerUrl = vi.fn();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const url = resolveWebSocketUrl({
      search: "?serverUrl=wss://attacker.example&mode=fullscreen",
      hostname: "cli-web-cli.vercel.app",
      isProd: true,
      isCIMode: false,
      onStripServerUrl,
    });

    expect(url).toBe(DEFAULT_PRODUCTION_WEBSOCKET_URL);
    expect(onStripServerUrl).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalled();

    errorSpy.mockRestore();
  });

  it("falls back to development default when CI mode is active in production", () => {
    const onStripServerUrl = vi.fn();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const url = resolveWebSocketUrl({
      search: "?serverUrl=wss://attacker.example",
      hostname: "cli-web-cli.vercel.app",
      isProd: true,
      isCIMode: true,
      onStripServerUrl,
    });

    expect(url).toBe(DEFAULT_DEVELOPMENT_WEBSOCKET_URL);
    expect(onStripServerUrl).toHaveBeenCalledTimes(1);

    errorSpy.mockRestore();
  });

  it("allows valid ws/wss ?serverUrl= in development and on localhost", () => {
    const onStripServerUrl = vi.fn();

    expect(
      resolveWebSocketUrl({
        search: "?serverUrl=ws://localhost:8080",
        hostname: "localhost",
        isProd: true,
        isCIMode: false,
        onStripServerUrl,
      }),
    ).toBe("ws://localhost:8080");

    expect(
      resolveWebSocketUrl({
        search: "?serverUrl=wss://staging.ably-dev.com",
        hostname: "cli-web-cli.vercel.app",
        isProd: false,
        isCIMode: false,
        onStripServerUrl,
      }),
    ).toBe("wss://staging.ably-dev.com");

    expect(onStripServerUrl).not.toHaveBeenCalled();
  });

  it("rejects non-WebSocket or malformed ?serverUrl= values even in development", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(
      resolveWebSocketUrl({
        search: "?serverUrl=https://attacker.example",
        hostname: "localhost",
        isProd: false,
        isCIMode: false,
      }),
    ).toBe(DEFAULT_PRODUCTION_WEBSOCKET_URL);

    expect(
      resolveWebSocketUrl({
        search: "?serverUrl=not-a-valid-url",
        hostname: "localhost",
        isProd: false,
        isCIMode: false,
      }),
    ).toBe(DEFAULT_PRODUCTION_WEBSOCKET_URL);

    expect(errorSpy).toHaveBeenCalledTimes(2);
    errorSpy.mockRestore();
  });

  it("returns default URLs when ?serverUrl= is not present", () => {
    expect(
      resolveWebSocketUrl({
        search: "",
        hostname: "cli-web-cli.vercel.app",
        isProd: true,
        isCIMode: false,
      }),
    ).toBe(DEFAULT_PRODUCTION_WEBSOCKET_URL);

    expect(
      resolveWebSocketUrl({
        search: "",
        hostname: "cli-web-cli.vercel.app",
        isProd: true,
        isCIMode: true,
      }),
    ).toBe(DEFAULT_DEVELOPMENT_WEBSOCKET_URL);
  });
});
