// apply-set-mob-spawning.ts
//
// An admin's `setMobSpawning` (the chat's `/mobs`), applied to a world's
// live game state in game-loop order. The setting itself is one field; the
// point of doing it here rather than on the main thread is that switching a
// world to a setting that keeps some mobs out also clears the ones of those
// kinds already in it — `peaceful` means free of damage-dealing mobs (the
// animals stay), `no-mobs` free of every mob, not merely "no new ones" — and
// removing mobs has to happen inside the tick so the removals are logged for
// the post-tick broadcast like any other despawn (clients drop the mob with
// no death effect, the same as a distance despawn).

import type { MobSpawningSetting } from "@/WorldDefinition";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { isMobTemperamentAllowed } from "@/Combat/mob-spawn-pool";
import type { IApplyDamageOpts } from "./combat-simulation-opts";

export interface IApplyMobSpawningSettingOpts extends IApplyDamageOpts {
  mob_spawning: MobSpawningSetting;
}

export interface IApplyMobSpawningSettingResult {
  /** The setting the world was in before the command. */
  previous: MobSpawningSetting;
  /** The setting the world is in now. */
  mob_spawning: MobSpawningSetting;
  /**
   * The mobs removed by the switch: those the new setting keeps out (the
   * monsters for `peaceful`, everything for `no-mobs`; none for `standard`).
   */
  cleared_mob_ids: readonly string[];
}

/**
 * Remove every mob the world's (new) setting keeps out, logging each as
 * `despawned` so the post-tick broadcast tells clients to drop it without a
 * death effect.
 */
function clearDisallowedMobs(opts: IApplyDamageOpts): string[] {
  const { state, log } = opts;
  const cleared: string[] = [];
  for (const [mob_id, mob] of Object.entries(state.mobs)) {
    const { temperament } = getMobTypeDefinition(mob.mob_type_id);
    if (isMobTemperamentAllowed(state.mob_spawning, temperament)) {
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
    cleared.push(mob_id);
  }
  return cleared;
}

/**
 * Switch the world's mob spawning setting. The spawn timer is reset either
 * way so a world flipped back to `standard` starts its spawn interval fresh
 * rather than paying off spawn debt at once; a setting that keeps some mobs
 * out additionally clears the ones of those kinds currently in the world
 * (`peaceful` its monsters, `no-mobs` everything). Applying the setting the
 * world is already in is harmless: nothing changes and no mob is touched
 * (the world holds none it keeps out).
 */
export function applyMobSpawningSetting(
  opts: IApplyMobSpawningSettingOpts,
): IApplyMobSpawningSettingResult {
  const { state, mob_spawning } = opts;
  const previous: MobSpawningSetting = state.mob_spawning;
  state.mob_spawning = mob_spawning;
  delete state.next_mob_spawn_tick;
  const cleared_mob_ids: readonly string[] = clearDisallowedMobs(opts);
  return { previous, mob_spawning, cleared_mob_ids };
}

export default applyMobSpawningSetting;
