import { describe, expect, test } from "bun:test";
import {
  describeDesktopRelease,
  formatFileSize,
  gitHubReleaseSchema,
  type GitHubRelease,
} from "./desktop-release-listing";

const asset = (name: string, size = 150_000_000) => ({
  name,
  size,
  browser_download_url: `https://github.com/o/r/releases/download/v0.0.43/${name}`,
});

const RELEASE: GitHubRelease = {
  tag_name: "v0.0.43",
  html_url: "https://github.com/o/r/releases/tag/v0.0.43",
  published_at: "2026-11-30T21:15:00Z",
  assets: [
    asset("Lorahworld-0.0.43-linux-x64.tar.gz"),
    asset("Lorahworld-0.0.43-linux-x86_64.AppImage", 142_400_000),
    asset("Lorahworld-0.0.43-macos-arm64.zip"),
    asset("Lorahworld-0.0.43-macos-arm64.dmg"),
    asset("Lorahworld-0.0.43-windows-x64.zip"),
    asset("Lorahworld-0.0.43-windows-x64-setup.exe"),
    asset("Lorahworld-0.0.43-windows-x64-setup.exe.blockmap", 160_000),
    asset("latest.yml", 400),
    asset("latest-mac.yml", 600),
    asset("latest-linux.yml", 400),
  ],
};

describe("describeDesktopRelease", () => {
  const listing = describeDesktopRelease(RELEASE);

  test("the version, its date and its page", () => {
    expect(listing.version).toBe("0.0.43");
    expect(listing.publishedOn).toBe("30 November 2026");
    expect(listing.releaseUrl).toBe(RELEASE.html_url);
  });

  test("each platform's packages, the one to offer first at the top; no metadata", () => {
    expect(
      listing.platforms.map((entry) => [entry.label, entry.downloads.map((download) => download.fileName)]),
    ).toEqual([
      ["Windows", ["Lorahworld-0.0.43-windows-x64-setup.exe", "Lorahworld-0.0.43-windows-x64.zip"]],
      ["macOS", ["Lorahworld-0.0.43-macos-arm64.dmg", "Lorahworld-0.0.43-macos-arm64.zip"]],
      ["Linux", ["Lorahworld-0.0.43-linux-x86_64.AppImage", "Lorahworld-0.0.43-linux-x64.tar.gz"]],
    ]);
  });

  test("what each one is", () => {
    const appImage = listing.platforms[2]?.downloads[0];
    expect(appImage).toMatchObject({
      formatId: "linux-appimage",
      primary: true,
      updatesItself: true,
      size: "142 MB",
      architecture: "x64",
      url: "https://github.com/o/r/releases/download/v0.0.43/Lorahworld-0.0.43-linux-x86_64.AppImage",
    });
    expect(listing.platforms[1]?.downloads[0]?.architecture).toBe("Apple silicon");
  });

  test("a platform with nothing published is left out", () => {
    const linuxOnly = describeDesktopRelease({
      ...RELEASE,
      published_at: null,
      assets: [asset("Lorahworld-0.0.43-linux-x86_64.AppImage")],
    });
    expect(linuxOnly.platforms.map((entry) => entry.platform)).toEqual(["linux"]);
    expect(linuxOnly.publishedOn).toBeNull();
  });
});

describe("gitHubReleaseSchema", () => {
  test("reads GitHub's release, ignoring the rest of it", () => {
    const parsed = gitHubReleaseSchema.parse({ ...RELEASE, id: 1, draft: false, body: "notes" });
    expect(parsed.assets).toHaveLength(RELEASE.assets.length);
  });
});

describe("formatFileSize", () => {
  test("in a player's words", () => {
    expect(formatFileSize(142_400_000)).toBe("142 MB");
    expect(formatFileSize(1_250_000_000)).toBe("1.3 GB");
    expect(formatFileSize(980_000)).toBe("980 KB");
    expect(formatFileSize(12)).toBe("1 KB");
  });
});
