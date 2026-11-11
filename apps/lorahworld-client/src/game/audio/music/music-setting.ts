// music-setting.ts
//
// Which theme the place calls for: the tutorial vale's, a dungeon's (the
// Demon King's Castle its own), or the overworld's by day or by night —
// the night theme taking over at dusk and the day's at dawn, with a band
// between so twilight does not flip between them — and how stirred the
// place is before any monster shows: an uncleared dungeon keeps the music
// on edge, a cleared one lets it rest. Nothing plays until the world's
// clock is known. Pure.

import type { AtmosphereTypeId } from "@lorahworld/common/Atmosphere";
import type { DungeonTypeId } from "@lorahworld/common/Dungeons";
import type { MusicThemeId } from "./themes/registry";

export const MUSIC_SETTINGS = [
  "overworld_day",
  "overworld_night",
  "tutorial",
  "dungeon",
  "demon_castle",
] as const satisfies readonly string[];

export type MusicSetting = (typeof MUSIC_SETTINGS)[number];

/** The theme each setting plays, and how stirred it is with no monster in sight. */
export const MUSIC_SETTING_THEMES: Readonly<Record<MusicSetting, { theme: MusicThemeId; base_intensity: number }>> = {
  overworld_day: { theme: "greenwold_morning", base_intensity: 0 },
  overworld_night: { theme: "lanternlight", base_intensity: 0 },
  tutorial: { theme: "hearth_of_the_vale", base_intensity: 0 },
  dungeon: { theme: "under_the_old_stones", base_intensity: 0.5 },
  demon_castle: { theme: "throne_of_the_demon_king", base_intensity: 0.6 },
};

/** Daylight the night theme gives way above, and the day theme below. */
export const NIGHT_TO_DAY_DAYLIGHT = 0.45 as const satisfies number;
export const DAY_TO_NIGHT_DAYLIGHT = 0.25 as const satisfies number;

export interface IMusicWorldContext {
  /** Whether a world is joined and its clock known. */
  in_world: boolean;
  atmosphere: AtmosphereTypeId;
  /** Daylight in [0, 1]. */
  daylight: number;
  in_tutorial: boolean;
  /** The dungeon this world is, or null outside dungeons. */
  dungeon_type_id: DungeonTypeId | null;
  dungeon_cleared: boolean;
}

/** The setting the place calls for (null: no music yet), keeping day or night inside the twilight band. */
export function resolveMusicSetting(context: IMusicWorldContext, previous: MusicSetting | null): MusicSetting | null {
  if (!context.in_world) {
    return null;
  }
  if (context.in_tutorial) {
    return "tutorial";
  }
  if (context.dungeon_type_id === "demon_castle") {
    return "demon_castle";
  }
  if (context.dungeon_type_id !== null || context.atmosphere === "cavern") {
    return "dungeon";
  }
  if (previous === "overworld_night") {
    return context.daylight > NIGHT_TO_DAY_DAYLIGHT ? "overworld_day" : "overworld_night";
  }
  if (previous === "overworld_day") {
    return context.daylight < DAY_TO_NIGHT_DAYLIGHT ? "overworld_night" : "overworld_day";
  }
  return context.daylight >= (NIGHT_TO_DAY_DAYLIGHT + DAY_TO_NIGHT_DAYLIGHT) / 2 ? "overworld_day" : "overworld_night";
}

/** How stirred the setting keeps the music with no danger near (a cleared dungeon is calm). */
export function musicBaseIntensity(setting: MusicSetting, context: IMusicWorldContext): number {
  if (context.dungeon_cleared) {
    return 0;
  }
  return MUSIC_SETTING_THEMES[setting].base_intensity;
}

/** Whether moving between two settings is a change of place (crossfade now) rather than of the hour (wait for a phrase end). */
export function isChangeOfPlace(from: MusicSetting, to: MusicSetting): boolean {
  const overworld = (setting: MusicSetting): boolean => setting === "overworld_day" || setting === "overworld_night";
  return !(overworld(from) && overworld(to));
}
