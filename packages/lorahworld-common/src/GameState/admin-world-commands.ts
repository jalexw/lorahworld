// admin-world-commands.ts
//
// Privileged commands an admin runs against a whole world's live game state
// rather than one player in it — switching the world's weather (the chat's
// `/weather`) or its mob spawning setting (`/mobs`). They ride the game
// loop's discrete action queue like
// the per-player commands in `admin-player-commands.ts`, so they apply in
// game-loop order, but need no request-id round trip: whether a world can
// take the command at all (is it loaded? can its atmosphere have that
// weather?) is decided on the main thread from the world's atmosphere
// before the command is forwarded, so the loop's answer is never a surprise.

import type { WeatherCondition } from "@/Atmosphere/WeatherCondition";
import type { MobSpawningSetting } from "@/WorldDefinition";

/** Switch the world's weather and start a fresh spell of it. */
export interface ISetWeatherCommand {
  type: "setWeather";
  weather: WeatherCondition;
}

/**
 * Switch the world's mob spawning setting. Flipping to `peaceful` also
 * clears every mob already in the world (see apply-set-mob-spawning.ts).
 */
export interface ISetMobSpawningCommand {
  type: "setMobSpawning";
  mob_spawning: MobSpawningSetting;
}

export type TAdminWorldCommand = ISetWeatherCommand | ISetMobSpawningCommand;

export function isAdminWorldCommand(
  input: unknown,
): input is TAdminWorldCommand {
  if (typeof input !== "object" || input === null || !("type" in input)) {
    return false;
  }
  return input.type === "setWeather" || input.type === "setMobSpawning";
}
