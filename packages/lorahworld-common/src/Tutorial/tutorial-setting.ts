// tutorial-setting.ts
//
// The game server's TUTORIAL_WORLD setting: whether a character entering
// the server for the first time starts in the tutorial world
// ('enabled') or goes straight to the default world ('disabled', in which
// case they count as having skipped it). Read once at boot (see the
// server's utils/config.ts); characters who finished or skipped the
// tutorial are never sent back whatever it is later switched to.

export const TUTORIAL_SETTINGS = ["enabled", "disabled"] as const satisfies readonly string[];

export type TutorialSetting = (typeof TUTORIAL_SETTINGS)[number];

/** New servers walk their new characters through the tutorial. */
export const DEFAULT_TUTORIAL_SETTING = "enabled" as const satisfies TutorialSetting;

export function isValidTutorialSetting(value: unknown): value is TutorialSetting {
  return typeof value === "string" && (TUTORIAL_SETTINGS as readonly string[]).includes(value);
}
