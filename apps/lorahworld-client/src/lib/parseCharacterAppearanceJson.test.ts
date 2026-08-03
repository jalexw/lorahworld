import { describe, expect, test } from "bun:test";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { parseCharacterAppearanceJson } from "./parseCharacterAppearanceJson";

describe("parseCharacterAppearanceJson", () => {
  test("accepts an appearance exported by the character editor", () => {
    const exported: string = JSON.stringify(DefaultCharacterAppearance, null, 2);

    const result = parseCharacterAppearanceJson(exported);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.appearance).toEqual(DefaultCharacterAppearance);
    }
  });

  test("rejects a file that is not JSON", () => {
    const result = parseCharacterAppearanceJson("<html>nope</html>");

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.length).toBeGreaterThan(0);
    }
  });

  test("rejects an appearance with an invalid color", () => {
    const result = parseCharacterAppearanceJson(
      JSON.stringify({ ...DefaultCharacterAppearance, skinColor: "puce" }),
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("skinColor");
    }
  });

  test("rejects unknown appearance properties", () => {
    const result = parseCharacterAppearanceJson(
      JSON.stringify({ ...DefaultCharacterAppearance, hasJetpack: true }),
    );

    expect(result.success).toBe(false);
  });

  test("defaults the config version when it is missing", () => {
    const { version, ...withoutVersion } = DefaultCharacterAppearance;

    const result = parseCharacterAppearanceJson(
      JSON.stringify(withoutVersion),
    );

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.appearance.version).toBe(version);
    }
  });
});
