import { describe, expect, test } from "bun:test";
import path from "node:path";
import {
  DEFAULT_DESKTOP_RELEASES_REPOSITORY,
  DESKTOP_DOWNLOAD_FORMATS,
  classifyDesktopReleaseFile,
} from "@lorahworld/common/DesktopRelease";

const APP_ROOT: string = path.resolve(import.meta.dirname, "../..");

interface BuilderConfig {
  extraMetadata: { version: string; lorahworld: { signed: unknown } };
  publish: { provider: string; owner: string; repo: string };
  linux: { target: string[]; artifactName: string };
  win: { target: string[]; artifactName: string };
  nsis: { artifactName: string };
  mac: { target: string[]; artifactName: string };
}

const config = (await import(path.join(APP_ROOT, "electron-builder.cjs"))).default as BuilderConfig;

/** What electron-builder names a package: its template filled in. */
function fill(template: string, arch: string, ext: string): string {
  return template
    .replace("${version}", config.extraMetadata.version)
    .replace("${arch}", arch)
    .replace("${ext}", ext);
}

describe("the packaged app's update feed", () => {
  // The workflow publishes there and the site's /downloads page lists it
  test("is the releases repository everyone else names", () => {
    expect(config.publish.provider).toBe("github");
    expect(`${config.publish.owner}/${config.publish.repo}`).toBe(DEFAULT_DESKTOP_RELEASES_REPOSITORY);
  });

  test("the app is told whether it was signed", () => {
    expect(typeof config.extraMetadata.lorahworld.signed).toBe("boolean");
  });
});

describe("the packages' names", () => {
  // As electron-builder fills them in on each platform's runner (an AppImage
  // names x64 x86_64)
  const packages: string[] = [
    fill(config.linux.artifactName, "x86_64", "AppImage"),
    fill(config.linux.artifactName, "x64", "tar.gz"),
    fill(config.nsis.artifactName, "x64", "exe"),
    fill(config.win.artifactName, "x64", "zip"),
    fill(config.mac.artifactName, "arm64", "dmg"),
    fill(config.mac.artifactName, "arm64", "zip"),
  ];

  test("are the targets packaged", () => {
    expect(config.linux.target).toEqual(["AppImage", "tar.gz"]);
    expect(config.win.target).toEqual(["nsis", "zip"]);
    expect(config.mac.target).toEqual(["dmg", "zip"]);
  });

  // So the /downloads page lists every one of them
  test("are each a format the downloads page knows, all of them covered", () => {
    const formats = packages.map((name: string) => classifyDesktopReleaseFile(name)?.format.id ?? name);
    expect(formats.sort()).toEqual(DESKTOP_DOWNLOAD_FORMATS.map((format) => format.id).sort());
  });
});
