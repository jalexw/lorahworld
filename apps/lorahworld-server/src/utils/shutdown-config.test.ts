import { describe, expect, test } from "bun:test";
import {
  DEFAULT_AUTOSAVE_INTERVAL_SECONDS,
  DEFAULT_SHUTDOWN_TIMEOUT_SECONDS,
  parseAutosaveIntervalMs,
  parseShutdownTimeoutMs,
} from "./shutdown-config";

describe("parseAutosaveIntervalMs", () => {
  test.each([undefined, "", "  "])("defaults to a minute when the variable is %p", (raw) => {
    expect(DEFAULT_AUTOSAVE_INTERVAL_SECONDS).toBe(60);
    expect(parseAutosaveIntervalMs(raw)).toBe(60_000);
  });

  test("reads whole seconds, and 0 turns the autosave off", () => {
    expect(parseAutosaveIntervalMs("30")).toBe(30_000);
    expect(parseAutosaveIntervalMs(" 300 ")).toBe(300_000);
    expect(parseAutosaveIntervalMs("0")).toBe(0);
  });

  test.each(["-1", "1.5", "soon", "3601"])("refuses %p", (raw) => {
    expect(() => parseAutosaveIntervalMs(raw)).toThrow("AUTOSAVE_INTERVAL_SECONDS");
  });
});

describe("parseShutdownTimeoutMs", () => {
  test.each([undefined, ""])("defaults to 20 s when the variable is %p", (raw) => {
    expect(parseShutdownTimeoutMs(raw)).toBe(DEFAULT_SHUTDOWN_TIMEOUT_SECONDS * 1000);
  });

  test("reads whole seconds", () => {
    expect(parseShutdownTimeoutMs("5")).toBe(5_000);
  });

  test.each(["0", "-3", "2.5", "601", "never"])("refuses %p", (raw) => {
    expect(() => parseShutdownTimeoutMs(raw)).toThrow("SHUTDOWN_TIMEOUT_SECONDS");
  });
});
