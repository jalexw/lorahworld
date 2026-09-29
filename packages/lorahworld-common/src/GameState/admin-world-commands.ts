// admin-world-commands.ts
//
// Privileged commands an admin runs against a whole world's live game state
// rather than one player in it — switching the world's weather (the chat's
// `/weather`), its mob spawning setting (`/mobs`) or its inventory-on-death
// rule (`/ondeath`). They ride the game
// loop's discrete action queue like
// the per-player commands in `admin-player-commands.ts`, so they apply in
// game-loop order, but need no request-id round trip: whether a world can
// take the command at all (is it loaded? can its atmosphere have that
// weather?) is decided on the main thread from the world's atmosphere
// before the command is forwarded, so the loop's answer is never a surprise.

import type { WeatherCondition } from "@/Atmosphere/WeatherCondition";
import type {
  InventoryOnDeathSetting,
  MobSpawningSetting,
} from "@/WorldDefinition";

/** Switch the world's weather and start a fresh spell of it. */
export interface ISetWeatherCommand {
  type: "setWeather";
  weather: WeatherCondition;
}

/**
 * Switch the world's mob spawning setting. Flipping to a setting that keeps
 * some mobs out also clears the ones of those kinds already in the world —
 * `peaceful` its monsters, `no-mobs` everything (see
 * apply-set-mob-spawning.ts).
 */
export interface ISetMobSpawningCommand {
  type: "setMobSpawning";
  mob_spawning: MobSpawningSetting;
}

/**
 * Switch what a killed player's inventory does in the world (see
 * apply-set-inventory-on-death.ts); decides the next death, touches nothing
 * already dropped or carried.
 */
export interface ISetInventoryOnDeathCommand {
  type: "setInventoryOnDeath";
  inventory_on_death: InventoryOnDeathSetting;
}

export type TAdminWorldCommand =
  | ISetWeatherCommand
  | ISetMobSpawningCommand
  | ISetInventoryOnDeathCommand;

export function isAdminWorldCommand(
  input: unknown,
): input is TAdminWorldCommand {
  if (typeof input !== "object" || input === null || !("type" in input)) {
    return false;
  }
  return (
    input.type === "setWeather" ||
    input.type === "setMobSpawning" ||
    input.type === "setInventoryOnDeath"
  );
}
