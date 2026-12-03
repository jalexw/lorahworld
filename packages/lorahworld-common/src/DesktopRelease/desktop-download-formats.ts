// desktop-download-formats.ts
//
// The files a release of the desktop app offers, as data: one entry per
// package format electron-builder makes (apps/lorahworld-desktop/
// electron-builder.cjs names them `Lorahworld-<version>-<platform>-<arch>
// <suffix>`). The /downloads page lists a release's files through this
// table, and the shell's tests check that every file its config names is in
// it — so renaming a package cannot silently drop it from the page.
//
// A release also carries the update metadata (`latest*.yml`) and the block
// maps for differential updates; those are for the app, not for players, and
// are not formats.

export type DesktopPlatform = "windows" | "macos" | "linux";

export type DesktopDownloadFormatId =
  | "windows-installer"
  | "windows-portable"
  | "macos-disk-image"
  | "macos-zip"
  | "linux-appimage"
  | "linux-tarball";

export interface DesktopDownloadFormat {
  id: DesktopDownloadFormatId;
  platform: DesktopPlatform;
  /** The end of the file's name, after the architecture. */
  suffix: string;
  /** What the file is, in a few words. */
  label: string;
  /** What the player does with it. */
  description: string;
  /**
   * Whether the app, installed from this file, updates itself (see the
   * shell's updates/update-mode.ts). On macOS that takes a signed build.
   */
  updatesItself: boolean;
  /** The file a player of the platform is offered first. */
  primary: boolean;
}

export const DESKTOP_PLATFORMS: readonly DesktopPlatform[] = ["windows", "macos", "linux"];

export const DESKTOP_PLATFORM_LABELS: Readonly<Record<DesktopPlatform, string>> = {
  windows: "Windows",
  macos: "macOS",
  linux: "Linux",
};

/** Every format, the primary one of each platform first. */
export const DESKTOP_DOWNLOAD_FORMATS: readonly DesktopDownloadFormat[] = [
  {
    id: "windows-installer",
    platform: "windows",
    suffix: "-setup.exe",
    label: "Installer",
    description: "Installs Lorahworld for you, with a Start menu shortcut.",
    updatesItself: true,
    primary: true,
  },
  {
    id: "windows-portable",
    platform: "windows",
    suffix: ".zip",
    label: "Portable (.zip)",
    description: "Unzip anywhere and run Lorahworld.exe. Download new versions yourself.",
    updatesItself: false,
    primary: false,
  },
  {
    id: "macos-disk-image",
    platform: "macos",
    suffix: ".dmg",
    label: "Disk image",
    description:
      "Open it and drag Lorahworld into Applications. If macOS says it cannot verify the app, click Open Anyway in System Settings → Privacy & Security.",
    updatesItself: true,
    primary: true,
  },
  {
    id: "macos-zip",
    platform: "macos",
    suffix: ".zip",
    label: "App (.zip)",
    description:
      "The app itself, zipped: unzip it into Applications. If macOS says it cannot verify the app, click Open Anyway in System Settings → Privacy & Security.",
    updatesItself: true,
    primary: false,
  },
  {
    id: "linux-appimage",
    platform: "linux",
    suffix: ".AppImage",
    label: "AppImage",
    description: "Make it executable and run it — on a Steam Deck too.",
    updatesItself: true,
    primary: true,
  },
  {
    id: "linux-tarball",
    platform: "linux",
    suffix: ".tar.gz",
    label: "Archive (.tar.gz)",
    description: "Unpack anywhere and run lorahworld. Download new versions yourself.",
    updatesItself: false,
    primary: false,
  },
];

/** A release file recognised as one of the formats above. */
export interface DesktopReleaseFile {
  fileName: string;
  /** The app's version, as in the file's name. */
  version: string;
  platform: DesktopPlatform;
  /** The architecture as electron-builder names it: x64, x86_64, arm64, … */
  arch: string;
  format: DesktopDownloadFormat;
}

const FILE_NAME_PATTERN: RegExp =
  /^Lorahworld-(?<version>\d+\.\d+\.\d+(?:-[0-9A-Za-z.]+)?)-(?<platform>windows|macos|linux)-(?<arch>[A-Za-z0-9_]+)(?<suffix>[-.].+)$/;

/**
 * Which format a release file is, from its name — null for anything that is
 * not a package a player downloads (update metadata, block maps, notes).
 */
export function classifyDesktopReleaseFile(fileName: string): DesktopReleaseFile | null {
  const groups = FILE_NAME_PATTERN.exec(fileName)?.groups;
  if (groups === undefined) {
    return null;
  }
  const { version, platform, arch, suffix } = groups;
  const format: DesktopDownloadFormat | undefined = DESKTOP_DOWNLOAD_FORMATS.find(
    (candidate: DesktopDownloadFormat): boolean =>
      candidate.platform === platform && candidate.suffix === suffix,
  );
  if (format === undefined || version === undefined || arch === undefined) {
    return null;
  }
  return { fileName, version, platform: format.platform, arch, format };
}

/** The architecture in a player's words: "x64", "Apple silicon", "ARM64". */
export function describeDesktopArchitecture(platform: DesktopPlatform, arch: string): string {
  switch (arch) {
    case "x64":
    case "x86_64":
    case "amd64":
      return platform === "macos" ? "Intel" : "x64";
    case "arm64":
    case "aarch64":
      return platform === "macos" ? "Apple silicon" : "ARM64";
    default:
      return arch;
  }
}
