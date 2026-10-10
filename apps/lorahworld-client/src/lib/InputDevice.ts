// InputDevice.ts
//
// What kind of device the game is being played on, as far as its controls
// care: whether the primary pointer is a finger (so the touch controls —
// the virtual joystick, the action buttons, drag-to-look — replace the
// mouse and keyboard) and whether the viewport is phone-sized (so the game
// offers to go fullscreen, where a phone browser's own chrome would
// otherwise eat the screen). Pure: the media queries are strings the hooks
// evaluate, and the preference resolution takes its inputs as arguments.

import { z } from "zod";

/**
 * A touch-first device: the primary pointer is a finger (a phone, a
 * tablet). A laptop with a touchscreen still reports a fine pointer — its
 * mouse — so it keeps the mouse-and-keyboard controls unless the player
 * turns the touch controls on by hand.
 */
export const COARSE_POINTER_MEDIA_QUERY = "(pointer: coarse)" as const;

/**
 * A phone-sized viewport: narrower than a tablet in portrait, or shorter
 * than one in landscape (a phone held sideways is wide but under 500 CSS
 * pixels tall).
 */
export const PHONE_SIZE_MEDIA_QUERY =
  "(max-width: 767px), (max-height: 500px)" as const;

/**
 * The player's say over the touch controls (the game menu's "Touch
 * controls" select): `auto` shows them on touch-first devices only, `on`
 * always (a touchscreen laptop, or trying them out with a mouse), `off`
 * never (a phone with a keyboard and mouse plugged in).
 */
export const touchControlsPreferenceSchema = z.enum(["auto", "on", "off"]);

export type TouchControlsPreference = z.infer<typeof touchControlsPreferenceSchema>;

export const DEFAULT_TOUCH_CONTROLS_PREFERENCE: TouchControlsPreference = "auto";

export const TOUCH_CONTROLS_PREFERENCE_LABELS: Record<TouchControlsPreference, string> = {
  auto: "Automatic (touch screens)",
  on: "Always on",
  off: "Off",
};

/**
 * Whether the touch controls are shown, from the player's preference and
 * whether the device's primary pointer is coarse.
 */
export function resolveTouchControlsEnabled(
  preference: TouchControlsPreference,
  coarsePointer: boolean,
): boolean {
  switch (preference) {
    case "on":
      return true;
    case "off":
      return false;
    case "auto":
      return coarsePointer;
    default: {
      const _exhaustive: never = preference;
      void _exhaustive;
      return coarsePointer;
    }
  }
}
