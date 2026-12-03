import { describe, expect, test } from "bun:test";
import {
  DEFAULT_DESKTOP_RELEASES_REPOSITORY,
  DESKTOP_DOWNLOAD_FORMATS,
  DESKTOP_PLATFORMS,
  classifyDesktopReleaseFile,
  describeDesktopArchitecture,
  desktopReleasesPageUrl,
  latestDesktopReleaseApiUrl,
  parseDesktopReleasesRepository,
} from "./index";

describe("parseDesktopReleasesRepository", () => {
  test("unset or blank: the default", () => {
    const [owner, repo] = DEFAULT_DESKTOP_RELEASES_REPOSITORY.split("/");
    expect(parseDesktopReleasesRepository(undefined)).toEqual({ owner: owner!, repo: repo! });
    expect(parseDesktopReleasesRepository("  ")).toEqual({ owner: owner!, repo: repo! });
  });

  test("reads owner/repo", () => {
    expect(parseDesktopReleasesRepository(" someone/lorahworld-releases ")).toEqual({
      owner: "someone",
      repo: "lorahworld-releases",
    });
  });

  test("refuses anything else", () => {
    for (const value of ["lorahworld", "a/b/c", "https://github.com/a/b", "a /b", "/b"]) {
      expect(() => parseDesktopReleasesRepository(value)).toThrow(/owner\/repo/);
    }
  });

  test("its addresses", () => {
    const repository = { owner: "a", repo: "b" };
    expect(desktopReleasesPageUrl(repository)).toBe("https://github.com/a/b/releases");
    expect(latestDesktopReleaseApiUrl(repository)).toBe(
      "https://api.github.com/repos/a/b/releases/latest",
    );
  });
});

describe("classifyDesktopReleaseFile", () => {
  // A release's files, as the workflow publishes them
  const RELEASE: Record<string, string | null> = {
    "Lorahworld-0.0.42-windows-x64-setup.exe": "windows-installer",
    "Lorahworld-0.0.42-windows-x64.zip": "windows-portable",
    "Lorahworld-0.0.42-macos-arm64.dmg": "macos-disk-image",
    "Lorahworld-0.0.42-macos-arm64.zip": "macos-zip",
    "Lorahworld-0.0.42-linux-x86_64.AppImage": "linux-appimage",
    "Lorahworld-0.0.42-linux-x64.tar.gz": "linux-tarball",
    "Lorahworld-0.0.42-windows-x64-setup.exe.blockmap": null,
    "Lorahworld-0.0.42-macos-arm64.zip.blockmap": null,
    "latest.yml": null,
    "latest-mac.yml": null,
    "latest-linux.yml": null,
    "Lorahworld-0.0.42-plan9-x64.zip": null,
    "Something-0.0.42-windows-x64.zip": null,
  };

  test("recognises every package, and nothing else", () => {
    for (const [fileName, formatId] of Object.entries(RELEASE)) {
      expect([fileName, classifyDesktopReleaseFile(fileName)?.format.id ?? null]).toEqual([
        fileName,
        formatId,
      ]);
    }
  });

  test("reads the version and the architecture", () => {
    expect(classifyDesktopReleaseFile("Lorahworld-1.2.3-beta.1-linux-x86_64.AppImage")).toMatchObject({
      version: "1.2.3-beta.1",
      platform: "linux",
      arch: "x86_64",
    });
    expect(classifyDesktopReleaseFile("Lorahworld-0.0.42-windows-x64-setup.exe")).toMatchObject({
      version: "0.0.42",
      platform: "windows",
      arch: "x64",
    });
  });
});

describe("DESKTOP_DOWNLOAD_FORMATS", () => {
  test("each platform has exactly one primary format", () => {
    for (const platform of DESKTOP_PLATFORMS) {
      const primary = DESKTOP_DOWNLOAD_FORMATS.filter((f) => f.platform === platform && f.primary);
      expect([platform, primary.length]).toEqual([platform, 1]);
    }
  });

  test("ids and platform + suffix pairs are unique", () => {
    const ids = DESKTOP_DOWNLOAD_FORMATS.map((f) => f.id);
    const keys = DESKTOP_DOWNLOAD_FORMATS.map((f) => `${f.platform}${f.suffix}`);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("describeDesktopArchitecture", () => {
  test("in a player's words", () => {
    expect(describeDesktopArchitecture("macos", "arm64")).toBe("Apple silicon");
    expect(describeDesktopArchitecture("macos", "x64")).toBe("Intel");
    expect(describeDesktopArchitecture("linux", "x86_64")).toBe("x64");
    expect(describeDesktopArchitecture("windows", "arm64")).toBe("ARM64");
    expect(describeDesktopArchitecture("linux", "riscv64")).toBe("riscv64");
  });
});
