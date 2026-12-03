// update-dialogs.ts
//
// What the updater says to the player, as plain data for Electron's
// `dialog.showMessageBox`: the first button is the one Enter presses, the
// last the one Esc does.

export interface UpdateDialog {
  title: string;
  message: string;
  detail: string;
  buttons: string[];
  defaultId: number;
  cancelId: number;
}

/** A downloaded update: restart into it now, or let it install on quit. */
export function restartToUpdateDialog(version: string): UpdateDialog {
  return {
    title: "Update ready",
    message: `Lorahworld ${version} is ready to install`,
    detail:
      "Restart now to update, or keep playing: it installs by itself the next time you quit Lorahworld.",
    buttons: ["Restart now", "Later"],
    defaultId: 0,
    cancelId: 1,
  };
}

/** An update still downloading. */
export function updateDownloadingDialog(version: string, percent: number | null): UpdateDialog {
  const progress: string = percent === null ? "" : ` (${Math.floor(percent)}%)`;
  return {
    title: "Updating",
    message: `Lorahworld ${version} is downloading${progress}`,
    detail: "You will be asked to restart into it as soon as it is ready.",
    buttons: ["OK"],
    defaultId: 0,
    cancelId: 0,
  };
}

/** A new version this copy cannot install itself (notify mode). */
export function updateAvailableDialog(version: string): UpdateDialog {
  return {
    title: "Update available",
    message: `Lorahworld ${version} is available`,
    detail: "Download it from the Lorahworld site and install it over this copy.",
    buttons: ["Download", "Later"],
    defaultId: 0,
    cancelId: 1,
  };
}
