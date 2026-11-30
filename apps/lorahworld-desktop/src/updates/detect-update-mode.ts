// detect-update-mode.ts
//
// Reads how this copy was packaged and installed (update-mode.ts decides what
// follows): the update feed in its resources, an AppImage's path, the Windows
// installer's uninstaller beside the executable, and the build facts
// electron-builder.cjs wrote into its package.json.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { app } from "electron";
import { UPDATE_FEED_FILE, WINDOWS_UNINSTALLER_FILE, parseBuildFacts } from "./build-facts";
import { resolveUpdateMode, type UpdateMode } from "./update-mode";

function readPackageJson(): string | null {
  try {
    return readFileSync(path.join(app.getAppPath(), "package.json"), "utf8");
  } catch {
    return null;
  }
}

export function detectUpdateMode(enabled: boolean): UpdateMode {
  return resolveUpdateMode({
    enabled,
    isPackaged: app.isPackaged,
    platform: process.platform,
    hasUpdateFeed: app.isPackaged && existsSync(path.join(process.resourcesPath, UPDATE_FEED_FILE)),
    appImage: process.env.APPIMAGE,
    installedByInstaller:
      process.platform === "win32" &&
      existsSync(path.join(path.dirname(process.execPath), WINDOWS_UNINSTALLER_FILE)),
    signed: parseBuildFacts(readPackageJson()).signed,
  });
}
