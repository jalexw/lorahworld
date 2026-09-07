import type { ServerMobState } from "@/Combat/ServerMobState";
import {
  MOB_DESPAWN_DISTANCE,
  MOB_DESPAWN_AFTER_SECONDS,
  secondsToTicks,
} from "@/Combat/combat-constants";
import type { ILorahworldServerGameState } from "../game-state-schema";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";

/**
 * Whether any player in the world (alive or waiting to respawn) stands
 * within `MOB_DESPAWN_DISTANCE` of the mob, measured horizontally so a mob
 * on a cliff above its player still counts as near.
 *
 * Dead players count on purpose: a lone player who dies should find the
 * field they were fighting on still populated when they respawn a few
 * seconds later, not wiped by the despawn timer while they were gone.
 */
function isAnyPlayerNear(
  state: ILorahworldServerGameState,
  mob: ServerMobState,
): boolean {
  for (const uid of state.users) {
    const playerMovement = state.player_positions[uid];
    if (!playerMovement) {
      continue;
    }
    const distance: number = Math.hypot(
      playerMovement.position[0] - mob.position[0],
      playerMovement.position[2] - mob.position[2],
    );
    if (distance <= MOB_DESPAWN_DISTANCE) {
      return true;
    }
  }
  return false;
}

/**
 * Cull mobs nobody is around to fight. Spawning places mobs around whoever
 * is playing, so as players roam the world would otherwise fill its mob cap
 * with creatures wandering abandoned countryside and stop spawning near
 * anyone. Each tick a mob farther than `MOB_DESPAWN_DISTANCE` from every
 * player starts (or keeps) a "distant since" timer; a player coming back
 * into range clears it, and a mob that stays distant for
 * `MOB_DESPAWN_AFTER_SECONDS` is removed with a `despawned` combat log
 * entry (so clients drop it without a death effect) — never instantly, so
 * a player briefly sprinting out of range does not watch their chaser blink
 * out of existence.
 *
 * A world with no players in it at all counts every mob as distant, so an
 * emptied world drains its mobs on the same timer.
 *
 * Worlds whose `mob_despawning` is `never` (dungeon-style maps that must be
 * cleared) skip all of this: their mobs stay until killed, and carry no
 * despawn clocks, so flipping such a world to `distant` starts every timer
 * fresh rather than culling at once.
 */
export function despawnDistantMobs(opts: ICombatSimulationOpts): void {
  const { state, config, logger, log } = opts;
  const mobIds: readonly string[] = Object.keys(state.mobs);
  if (mobIds.length === 0) {
    return;
  }
  if (state.mob_despawning === "never") {
    for (const mob_id of mobIds) {
      const mob = state.mobs[mob_id];
      if (mob) {
        delete mob.far_from_players_since_tick;
      }
    }
    return;
  }
  const server_tick: number = state.server_tick;
  const despawnAfterTicks: number = secondsToTicks(
    MOB_DESPAWN_AFTER_SECONDS,
    config.tickrate,
  );
  for (const mob_id of mobIds) {
    const mob = state.mobs[mob_id];
    if (!mob) {
      continue;
    }
    if (isAnyPlayerNear(state, mob)) {
      delete mob.far_from_players_since_tick;
      continue;
    }
    if (typeof mob.far_from_players_since_tick !== "number") {
      mob.far_from_players_since_tick = server_tick;
      continue;
    }
    if (server_tick - mob.far_from_players_since_tick < despawnAfterTicks) {
      continue;
    }
    delete state.mobs[mob_id];
    log({
      kind: "mobDespawned",
      mob_id,
      mob_type_id: mob.mob_type_id,
      position: mob.position,
      reason: "despawned",
    });
    if (config.debug) {
      logger.verbose(
        `Despawned ${mob.mob_type_id} '${mob_id}' at ` +
          `(${mob.position[0].toFixed(2)},${mob.position[1].toFixed(2)},` +
          `${mob.position[2].toFixed(2)}): no player within ` +
          `${MOB_DESPAWN_DISTANCE} units for ${MOB_DESPAWN_AFTER_SECONDS}s`,
      );
    }
  }
}

export default despawnDistantMobs;
