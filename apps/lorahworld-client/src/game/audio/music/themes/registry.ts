// registry.ts
//
// Every theme of the soundtrack, by id, and where each plays
// (`../music-setting.ts` picks the setting from the world the player is
// in). Adding a theme is an entry here and its file beside this one; the
// tests read every one through (each bar of each tune filling its metre,
// every form naming real sections).

import type { IMusicThemeDefinition } from "./MusicThemeDefinition";
import { GREENWOLD_MORNING } from "./greenwold-morning";
import { HEARTH_OF_THE_VALE } from "./hearth-of-the-vale";
import { LANTERNLIGHT } from "./lanternlight";
import { THRONE_OF_THE_DEMON_KING } from "./throne-of-the-demon-king";
import { UNDER_THE_OLD_STONES } from "./under-the-old-stones";

export const MUSIC_THEMES = {
  greenwold_morning: GREENWOLD_MORNING,
  lanternlight: LANTERNLIGHT,
  hearth_of_the_vale: HEARTH_OF_THE_VALE,
  under_the_old_stones: UNDER_THE_OLD_STONES,
  throne_of_the_demon_king: THRONE_OF_THE_DEMON_KING,
} as const satisfies Record<string, IMusicThemeDefinition>;

export type MusicThemeId = keyof typeof MUSIC_THEMES;

export const MUSIC_THEME_IDS = Object.keys(MUSIC_THEMES) as readonly MusicThemeId[];

export function getMusicThemeDefinition(id: MusicThemeId): IMusicThemeDefinition {
  return MUSIC_THEMES[id];
}
