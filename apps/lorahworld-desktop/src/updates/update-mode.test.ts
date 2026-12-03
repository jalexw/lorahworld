import { describe, expect, test } from "bun:test";
import { resolveUpdateMode, type UpdateModeInput } from "./update-mode";

const PACKAGED: UpdateModeInput = {
  enabled: true,
  isPackaged: true,
  platform: "linux",
  hasUpdateFeed: true,
  appImage: undefined,
  installedByInstaller: false,
  signed: false,
};

const mode = (input: Partial<UpdateModeInput>): string =>
  resolveUpdateMode({ ...PACKAGED, ...input }).kind;

describe("resolveUpdateMode", () => {
  test("installs where the copy can be replaced", () => {
    expect(mode({ platform: "win32", installedByInstaller: true })).toBe("install");
    expect(mode({ platform: "darwin", signed: true })).toBe("install");
    expect(mode({ platform: "linux", appImage: "/home/deck/Lorahworld.AppImage" })).toBe("install");
  });

  test("only tells of new versions where it cannot", () => {
    // The portable .zip
    expect(mode({ platform: "win32", installedByInstaller: false })).toBe("notify");
    // macOS will not install over an unsigned app
    expect(mode({ platform: "darwin", signed: false })).toBe("notify");
  });

  test("does not look at all from source, from the .tar.gz, without a feed, or when told not to", () => {
    expect(mode({ isPackaged: false, platform: "win32", installedByInstaller: true })).toBe("off");
    expect(mode({ platform: "linux", appImage: undefined })).toBe("off");
    expect(mode({ platform: "linux", appImage: "" })).toBe("off");
    expect(mode({ hasUpdateFeed: false, platform: "darwin", signed: true })).toBe("off");
    expect(mode({ enabled: false, platform: "darwin", signed: true })).toBe("off");
    expect(mode({ platform: "freebsd" })).toBe("off");
  });

  test("says why", () => {
    expect(resolveUpdateMode({ ...PACKAGED, enabled: false })).toEqual({
      kind: "off",
      reason: "turned off with --no-updates",
    });
  });
});
