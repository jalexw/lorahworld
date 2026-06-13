import { describe, expect, test } from "bun:test";
import resolveWorldId from "./resolve-world-id";
import { MAX_WORLD_ID_LENGTH } from "@lorahworld/common/WorldDefinition";

const DEFAULT = "lorahworld";

describe("resolveWorldId", () => {
  test("falls back to the default when no world is requested", () => {
    expect(resolveWorldId(undefined, DEFAULT)).toBe(DEFAULT);
    expect(resolveWorldId("", DEFAULT)).toBe(DEFAULT);
    expect(resolveWorldId("   ", DEFAULT)).toBe(DEFAULT);
  });

  test("falls back to the default for non-string values (e.g. query arrays)", () => {
    expect(resolveWorldId(["alpha", "beta"], DEFAULT)).toBe(DEFAULT);
    expect(resolveWorldId(42, DEFAULT)).toBe(DEFAULT);
  });

  test("honors a valid requested world id and trims it", () => {
    expect(resolveWorldId("alpha", DEFAULT)).toBe("alpha");
    expect(resolveWorldId("  beta  ", DEFAULT)).toBe("beta");
  });

  test("falls back to the default when the requested id is too long", () => {
    const tooLong = "x".repeat(MAX_WORLD_ID_LENGTH + 1);
    expect(resolveWorldId(tooLong, DEFAULT)).toBe(DEFAULT);
  });
});
