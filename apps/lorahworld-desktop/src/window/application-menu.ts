// application-menu.ts
//
// The app's menu. Electron's default one binds keys a game uses to browser
// actions — Ctrl+W (crouching forwards) would close the window, Ctrl+R
// reload the page — so on Windows and Linux there is no menu at all. A Mac
// app without a menu has no Quit and no copy / paste, so there it keeps the
// standard three, whose shortcuts all sit on the Command key.

import { Menu } from "electron";

export function installApplicationMenu(platform: string = process.platform): void {
  if (platform !== "darwin") {
    Menu.setApplicationMenu(null);
    return;
  }
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([{ role: "appMenu" }, { role: "editMenu" }, { role: "windowMenu" }]),
  );
}
