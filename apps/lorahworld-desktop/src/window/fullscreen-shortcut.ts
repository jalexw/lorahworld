// fullscreen-shortcut.ts
//
// The keys that switch the game's window between fullscreen and a window:
// F11 everywhere, Alt+Enter as PC games have it, and Ctrl+Cmd+F on a Mac.

/** The part of a key press the shortcut reads (Electron's `Input`). */
export interface KeyPress {
  type: string;
  key: string;
  alt: boolean;
  control: boolean;
  meta: boolean;
  shift: boolean;
  isAutoRepeat?: boolean;
}

export function isFullscreenToggle(input: KeyPress, platform: string): boolean {
  // Once per press: a held key must not flicker the window
  if (input.type !== "keyDown" || input.isAutoRepeat === true) {
    return false;
  }
  if (input.key === "F11") {
    return !input.alt && !input.control && !input.meta && !input.shift;
  }
  if (input.key === "Enter") {
    return input.alt && !input.control && !input.meta && !input.shift;
  }
  if (platform === "darwin" && input.key.toLowerCase() === "f") {
    return input.control && input.meta && !input.alt && !input.shift;
  }
  return false;
}
