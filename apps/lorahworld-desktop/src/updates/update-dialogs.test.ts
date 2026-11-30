import { describe, expect, test } from "bun:test";
import {
  restartToUpdateDialog,
  updateAvailableDialog,
  updateDownloadingDialog,
  type UpdateDialog,
} from "./update-dialogs";

describe("the updater's dialogs", () => {
  const dialogs: UpdateDialog[] = [
    restartToUpdateDialog("1.2.0"),
    updateAvailableDialog("1.2.0"),
    updateDownloadingDialog("1.2.0", 41.7),
  ];

  test("name the version", () => {
    for (const dialog of dialogs) {
      expect(dialog.message).toContain("1.2.0");
    }
  });

  test("Enter and Esc press buttons that exist", () => {
    for (const dialog of dialogs) {
      expect(dialog.buttons[dialog.defaultId]).toBeDefined();
      expect(dialog.buttons[dialog.cancelId]).toBeDefined();
    }
  });

  test("the first button acts, the last puts it off", () => {
    expect(restartToUpdateDialog("1.2.0").buttons).toEqual(["Restart now", "Later"]);
    expect(updateAvailableDialog("1.2.0").buttons).toEqual(["Download", "Later"]);
  });

  test("a download's progress, when known", () => {
    expect(updateDownloadingDialog("1.2.0", 41.7).message).toBe("Lorahworld 1.2.0 is downloading (41%)");
    expect(updateDownloadingDialog("1.2.0", null).message).toBe("Lorahworld 1.2.0 is downloading");
  });
});
