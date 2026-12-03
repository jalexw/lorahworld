// start-auto-updates.ts
//
// Keeps the app up to date with the releases (electron-updater, reading the
// feed electron-builder.cjs wrote into the package): a look shortly after
// start and every few hours after, a download in the background, and the
// install when the player quits — or at once, if they choose to restart when
// asked. The question waits while the window is in the middle of play
// (update-status.ts). A copy that cannot install over itself only says that a
// new version is out (update-mode.ts).

import { dialog, shell, type BrowserWindow } from "electron";
import { autoUpdater, type ProgressInfo, type UpdateInfo } from "electron-updater";
import {
  restartToUpdateDialog,
  updateAvailableDialog,
  updateDownloadingDialog,
  type UpdateDialog,
} from "./update-dialogs";
import type { UpdateMode } from "./update-mode";
import { decideDownloadsRequest, versionToPrompt, type UpdateStatus } from "./update-status";

/** The first look waits for the window to settle and the player to get going. */
const FIRST_CHECK_DELAY_MS = 15_000;
/** Then every few hours, for a game left running. */
const CHECK_INTERVAL_MS = 4 * 60 * 60 * 1000;

export interface AutoUpdatesOptions {
  window: BrowserWindow;
  mode: UpdateMode;
  /** The site's downloads page, for what the app cannot do itself. */
  downloadsPageUrl: string;
}

export interface AutoUpdates {
  /** The page followed a link to /downloads (a refused app's "Update"). */
  handleDownloadsRequest: () => void;
}

const log = (message: string, ...rest: unknown[]): void =>
  console.log(`[lorahworld] [updates] ${message}`, ...rest);

export function startAutoUpdates({ window, mode, downloadsPageUrl }: AutoUpdatesOptions): AutoUpdates {
  const openDownloadsPage = (): void => {
    shell.openExternal(downloadsPageUrl).catch((e: unknown): void => {
      console.warn("[lorahworld] [updates] Could not open the downloads page:", e);
    });
  };
  if (mode.kind === "off") {
    log(`Not looking for updates: ${mode.reason}.`);
    return { handleDownloadsRequest: openDownloadsPage };
  }
  if (mode.kind === "notify") {
    log(`Only telling of updates: ${mode.reason}.`);
  }

  let status: UpdateStatus = { phase: "idle" };
  const prompted = new Set<string>();
  let dialogOpen = false;

  const show = async (content: UpdateDialog): Promise<number | null> => {
    if (dialogOpen || window.isDestroyed()) {
      return null;
    }
    dialogOpen = true;
    try {
      return (await dialog.showMessageBox(window, { type: "info", noLink: true, ...content })).response;
    } finally {
      dialogOpen = false;
    }
  };

  const restartIntoUpdate = (): void => {
    log("Restarting to install the update.");
    // Silently (no installer window on Windows), and start the new version
    setImmediate((): void => autoUpdater.quitAndInstall(true, true));
  };

  const askAboutVersion = async (version: string): Promise<void> => {
    prompted.add(version);
    if (mode.kind === "install") {
      if ((await show(restartToUpdateDialog(version))) === 0) {
        restartIntoUpdate();
      }
    } else if ((await show(updateAvailableDialog(version))) === 0) {
      openDownloadsPage();
    }
  };

  const promptIfDue = (): void => {
    if (window.isDestroyed()) {
      return;
    }
    const version: string | null = versionToPrompt(mode, status, {
      pageUrl: window.webContents.getURL(),
      prompted,
    });
    if (version !== null && !dialogOpen) {
      void askAboutVersion(version);
    }
  };

  const setStatus = (next: UpdateStatus): void => {
    status = next;
    promptIfDue();
  };

  autoUpdater.logger = {
    info: (message?: unknown): void => log(String(message)),
    warn: (message?: unknown): void => console.warn(`[lorahworld] [updates] ${String(message)}`),
    error: (message?: unknown): void => console.error(`[lorahworld] [updates] ${String(message)}`),
    debug: (): void => {},
  };
  autoUpdater.autoDownload = mode.kind === "install";
  autoUpdater.autoInstallOnAppQuit = mode.kind === "install";
  autoUpdater.allowPrerelease = false;
  autoUpdater.allowDowngrade = false;

  autoUpdater.on("checking-for-update", (): void => {
    // A download under way or done is not forgotten by another look
    if (status.phase !== "downloading" && status.phase !== "downloaded") {
      setStatus({ phase: "checking" });
    }
  });
  autoUpdater.on("update-not-available", (): void => setStatus({ phase: "up-to-date" }));
  autoUpdater.on("update-available", (info: UpdateInfo): void => {
    if (status.phase !== "downloaded") {
      setStatus({ phase: "available", version: info.version });
    }
  });
  autoUpdater.on("download-progress", (progress: ProgressInfo): void => {
    if (status.phase === "available" || status.phase === "downloading") {
      status = { phase: "downloading", version: status.version, percent: progress.percent };
    }
  });
  autoUpdater.on("update-downloaded", (info: UpdateInfo): void =>
    setStatus({ phase: "downloaded", version: info.version }),
  );
  autoUpdater.on("error", (error: Error): void => {
    console.warn("[lorahworld] [updates] Updating failed:", error.message);
    if (status.phase !== "downloaded") {
      setStatus({ phase: "failed", message: error.message });
    }
  });

  // A question held back during play is asked once the player leaves it
  window.webContents.on("did-navigate", promptIfDue);
  window.webContents.on("did-navigate-in-page", promptIfDue);

  const check = (): void => {
    if (status.phase === "downloaded") {
      return;
    }
    autoUpdater.checkForUpdates().catch((): void => {
      // Reported by the "error" event
    });
  };
  setTimeout(check, FIRST_CHECK_DELAY_MS);
  setInterval(check, CHECK_INTERVAL_MS);

  return {
    handleDownloadsRequest: (): void => {
      const action = decideDownloadsRequest(mode, status);
      switch (action.kind) {
        case "offer-restart":
          prompted.add(action.version);
          void show(restartToUpdateDialog(action.version)).then((response): void => {
            if (response === 0) {
              restartIntoUpdate();
            }
          });
          return;
        case "report-download":
          void show(updateDownloadingDialog(action.version, action.percent));
          return;
        case "open-downloads-page":
          openDownloadsPage();
          // And look again, in case the release is newer than the last look:
          // what is found downloads, and the player is asked to restart
          if (mode.kind === "install") {
            check();
          }
          return;
      }
    },
  };
}
