// apply-set-mob-spawning.ts
//
// An admin's `setMobSpawning` (the chat's `/mobs`), applied to a world's
// live game state in game-loop order. The setting itself is one field; the
// point of doing it here rather than on the main thread is that switching a
// world to `peaceful` also clears the mobs already in it — "peaceful" means
// free of damage-dealing mobs, not merely "no new ones" — and removing mobs
// has to happen inside the tick so the removals are logged for the post-tick
// broadcast like any other despawn (clients drop the mob with no death
// effect, the same as a distance despawn).

import type { MobSpawningSetting } from "@/WorldDefinition";
import type { IApplyDamageOpts } from "./combat-simulation-opts";

export interface IApplyMobSpawningSettingOpts extends IApplyDamageOpts {
  mob_spawning: MobSpawningSetting;
}

export interface IApplyMobSpawningSettingResult {
  /** The setting the world was in before the command. */
  previous: MobSpawningSetting;
  /** The setting the world is in now. */
  mob_spawning: MobSpawningSetting;
  /** The mobs removed by the switch (only ever non-empty for `peaceful`). */
  cleared_mob_ids: readonly string[];
}

/**
 * Remove every mob from the world, logging each as `despawned` so the
 * post-tick broadcast tells clients to drop it without a death effect.
 */
function clearAllMobs(opts: IApplyDamageOpts): string[] {
  const { state, log } = opts;
  const cleared: string[] = [];
  for (const [mob_id, mob] of Object.entries(state.mobs)) {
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
 * rather than paying off spawn debt at once; `peaceful` additionally
 * clears every mob currently in the world. Applying the setting the world
 * is already in is harmless: nothing changes and no mob is touched (a
 * peaceful world has none to clear).
 */
export function applyMobSpawningSetting(
  opts: IApplyMobSpawningSettingOpts,
): IApplyMobSpawningSettingResult {
  const { state, mob_spawning } = opts;
  const previous: MobSpawningSetting = state.mob_spawning;
  state.mob_spawning = mob_spawning;
  delete state.next_mob_spawn_tick;
  const cleared_mob_ids: readonly string[] =
    mob_spawning === "peaceful" ? clearAllMobs(opts) : [];
  return { previous, mob_spawning, cleared_mob_ids };
}

export default applyMobSpawningSetting;
