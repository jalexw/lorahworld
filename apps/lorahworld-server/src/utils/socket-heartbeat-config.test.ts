import { describe, expect, test } from "bun:test";
import {
  DEFAULT_SOCKET_PING_TIMEOUT_MS,
  parseSocketPingTimeoutMs,
} from "./socket-heartbeat-config";

describe("parseSocketPingTimeoutMs", () => {
  test("keeps Socket.IO's default when unset or blank", () => {
    expect(parseSocketPingTimeoutMs(undefined)).toBe(DEFAULT_SOCKET_PING_TIMEOUT_MS);
    expect(parseSocketPingTimeoutMs("  ")).toBe(DEFAULT_SOCKET_PING_TIMEOUT_MS);
    expect(DEFAULT_SOCKET_PING_TIMEOUT_MS).toBe(20_000);
  });

  test("reads a whole number of milliseconds", () => {
    expect(parseSocketPingTimeoutMs("180000")).toBe(180_000);
    expect(parseSocketPingTimeoutMs(" 45000 ")).toBe(45_000);
  });

  test("refuses to boot on an unusable value", () => {
    for (const raw of ["soon", "1.5", "-1", "0", "999", "600001"]) {
      expect(() => parseSocketPingTimeoutMs(raw)).toThrow(/SOCKET_PING_TIMEOUT_MS/);
    }
  });
});
