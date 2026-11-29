import { describe, expect, test } from "bun:test";
import { findPackagedApp, packagedExecutableCandidates } from "./find-packaged-app";

describe("packagedExecutableCandidates", () => {
  test("each platform's unpacked app, whatever its architecture", () => {
    expect(packagedExecutableCandidates("linux", ["linux-unpacked", "builder-debug.yml"])).toEqual([
      "linux-unpacked/lorahworld",
    ]);
    expect(packagedExecutableCandidates("linux", ["linux-arm64-unpacked"])).toEqual([
      "linux-arm64-unpacked/lorahworld",
    ]);
    expect(packagedExecutableCandidates("win32", ["win-unpacked", "Lorahworld.exe"])).toEqual([
      "win-unpacked/Lorahworld.exe",
    ]);
    expect(packagedExecutableCandidates("darwin", ["mac-arm64", "Lorahworld.dmg"])).toEqual([
      "mac-arm64/Lorahworld.app/Contents/MacOS/Lorahworld",
    ]);
    expect(packagedExecutableCandidates("darwin", ["mac"])).toEqual([
      "mac/Lorahworld.app/Contents/MacOS/Lorahworld",
    ]);
  });

  test("another platform's build is not this one's", () => {
    expect(packagedExecutableCandidates("linux", ["win-unpacked", "mac-arm64"])).toEqual([]);
  });
});

describe("findPackagedApp", () => {
  test("says how to package one when there is none", () => {
    expect(() => findPackagedApp("/nonexistent/release", "linux")).toThrow(/bun run package:dir/);
  });
});
