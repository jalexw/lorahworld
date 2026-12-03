// update-mode.ts
//
// How this copy of the app keeps up with new releases, decided once at start
// from how it was packaged and installed:
//
//   - "install": it downloads a new version in the background and installs it
//     when the player quits (or restarts when asked). The Windows installer's
//     copy, the Linux AppImage, and a signed macOS app — macOS only installs
//     updates over an app signed by the same developer.
//   - "notify": it cannot replace itself, but it can tell the player a new
//     version is out and open the downloads page: the portable Windows .zip,
//     an unsigned macOS app.
//   - "off": it does not look at all — running from source, the Linux
//     .tar.gz (electron-updater only reads the feed for an AppImage), a
//     package with no update feed, or `--no-updates`.

export type UpdateMode =
  | { kind: "install" }
  | { kind: "notify"; reason: string }
  | { kind: "off"; reason: string };

export interface UpdateModeInput {
  /** False with `--no-updates`. */
  enabled: boolean;
  /** Electron's `app.isPackaged`. */
  isPackaged: boolean;
  platform: NodeJS.Platform;
  /** Whether the package carries an update feed (`resources/app-update.yml`, see electron-builder.cjs). */
  hasUpdateFeed: boolean;
  /** The running AppImage's path (`$APPIMAGE`), set only when the app runs as one. */
  appImage: string | undefined;
  /** Whether the Windows installer's uninstaller sits beside the executable: an installed copy, not the portable .zip. */
  installedByInstaller: boolean;
  /** Whether the build was signed when packaged (the app's package.json, see build-facts.ts). */
  signed: boolean;
}

export function resolveUpdateMode({
  enabled,
  isPackaged,
  platform,
  hasUpdateFeed,
  appImage,
  installedByInstaller,
  signed,
}: UpdateModeInput): UpdateMode {
  if (!enabled) {
    return { kind: "off", reason: "turned off with --no-updates" };
  }
  if (!isPackaged) {
    return { kind: "off", reason: "running from source" };
  }
  if (!hasUpdateFeed) {
    return { kind: "off", reason: "this package has no update feed (app-update.yml)" };
  }
  switch (platform) {
    case "win32":
      return installedByInstaller
        ? { kind: "install" }
        : { kind: "notify", reason: "a portable copy cannot install updates over itself" };
    case "darwin":
      return signed
        ? { kind: "install" }
        : { kind: "notify", reason: "macOS installs updates only over a signed app" };
    case "linux":
      return appImage
        ? { kind: "install" }
        : { kind: "off", reason: "only the AppImage updates itself" };
    default:
      return { kind: "off", reason: `no updater for ${platform}` };
  }
}
