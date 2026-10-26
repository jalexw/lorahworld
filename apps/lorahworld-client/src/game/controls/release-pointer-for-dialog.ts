"use client";

// release-pointer-for-dialog.ts
//
// What a right click that opens a dialog (a chest, a crafting station)
// does before opening it: free the mouse, as the inventory key does, and
// hold back the browser's context menu that the same right click may
// still raise on release.

/** How long after opening a dialog its right click's context menu is held back. */
const TRAILING_CONTEXT_MENU_WINDOW_MS = 1000 as const satisfies number;

/**
 * The right click that opened the dialog also frees the mouse, and some
 * platforms fire its `contextmenu` on release — after the pointer lock is
 * gone, when the combat controls no longer swallow it — which would pop the
 * browser's menu over the dialog. Swallow that one.
 */
function suppressTrailingContextMenu(): void {
  const onContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
    stop();
  };
  const stop = (): void => {
    clearTimeout(timeout);
    window.removeEventListener("contextmenu", onContextMenu, true);
  };
  const timeout = setTimeout(stop, TRAILING_CONTEXT_MENU_WINDOW_MS);
  window.addEventListener("contextmenu", onContextMenu, true);
}

/** Free the mouse for a dialog a right click is opening. */
export function releasePointerForDialog(): void {
  if (typeof document !== "undefined" && document.pointerLockElement) {
    document.exitPointerLock();
    suppressTrailingContextMenu();
  }
}

export default releasePointerForDialog;
