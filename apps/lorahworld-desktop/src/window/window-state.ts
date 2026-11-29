// window-state.ts
//
// How the player last left the game's window, kept between launches in a
// small JSON file in the app's data directory. A game opens fullscreen
// unless the player chose a window (F11) — and then it opens as a window.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export interface WindowState {
  fullscreen: boolean;
}

export const DEFAULT_WINDOW_STATE: WindowState = { fullscreen: true };

export const WINDOW_STATE_FILE = "window-state.json" as const;

/** Reads a stored state; anything unreadable is the default. */
export function parseWindowState(json: string | null): WindowState {
  if (json === null) {
    return DEFAULT_WINDOW_STATE;
  }
  try {
    const value: unknown = JSON.parse(json);
    if (typeof value === "object" && value !== null && "fullscreen" in value) {
      const { fullscreen } = value as { fullscreen: unknown };
      if (typeof fullscreen === "boolean") {
        return { fullscreen };
      }
    }
  } catch {
    // A torn or hand-edited file: start from the default
  }
  return DEFAULT_WINDOW_STATE;
}

/** How to open the window: the launch's own choice, else as it was last left. */
export function resolveInitialFullscreen(requested: boolean | null, stored: WindowState): boolean {
  return requested ?? stored.fullscreen;
}

export async function loadWindowState(directory: string): Promise<WindowState> {
  try {
    return parseWindowState(await readFile(path.join(directory, WINDOW_STATE_FILE), "utf8"));
  } catch {
    return parseWindowState(null);
  }
}

export async function saveWindowState(directory: string, state: WindowState): Promise<void> {
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, WINDOW_STATE_FILE), `${JSON.stringify(state)}\n`);
}
