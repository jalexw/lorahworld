// broadcast-combat-log.ts
//
// The combat log (projectiles, damage, heals, spell effects, mobs gone)
// to the world. Entries carry only what the builder knew; the world id,
// tick and wall-clock timestamp are stamped here at broadcast time.

import type { TCombatLogEntry } from "@lorahworld/common/Combat";
import type { IBroadcastContext } from "./broadcast-context";
import { sendSkillsSnapshot } from "./broadcast-skills";
import { dispatchByKind, type TKindHandlers } from "./dispatch-by-kind";

const COMBAT_LOG_BROADCASTS: TKindHandlers<TCombatLogEntry, IBroadcastContext> = {
  projectileSpawned: ({ broadcaster, world_id, server_tick, timestamp }, { projectile }) =>
    broadcaster.projectileSpawned({
      type: "projectileSpawned",
      world: world_id,
      projectile_id: projectile.projectile_id,
      projectile_type_id: projectile.projectile_type_id,
      owner: projectile.owner,
      position: projectile.position,
      velocity: projectile.velocity,
      // Only projectiles that arc (arrows) carry it
      ...(projectile.gravity ? { gravity: projectile.gravity } : {}),
      // Only projectiles drawn at another size (an ember, a meteor)
      ...(projectile.scale !== undefined && projectile.scale !== 1
        ? { scale: projectile.scale }
        : {}),
      server_tick,
      server_timestamp: timestamp,
    }),
  projectileRemoved: ({ broadcaster, world_id, server_tick }, entry) =>
    broadcaster.projectileRemoved({
      type: "projectileRemoved",
      world: world_id,
      projectile_id: entry.projectile_id,
      position: entry.position,
      reason: entry.reason,
      server_tick,
    }),
  entityDamaged: ({ broadcaster, world_id, server_tick }, entry) =>
    broadcaster.entityDamaged({
      type: "entityDamaged",
      world: world_id,
      target: entry.target,
      source: entry.source,
      amount: entry.amount,
      position: entry.position,
      server_tick,
    }),
  entityHealed: ({ broadcaster, world_id, server_tick }, entry) =>
    broadcaster.entityHealed({
      type: "entityHealed",
      world: world_id,
      target: entry.target,
      source: entry.source,
      amount: entry.amount,
      position: entry.position,
      server_tick,
    }),
  spellEffect: ({ broadcaster, world_id, server_tick }, entry) =>
    broadcaster.spellEffectPlayed({
      type: "spellEffectPlayed",
      world: world_id,
      spell_id: entry.spell_id,
      caster: entry.caster,
      position: entry.position,
      radius: entry.radius,
      targets: entry.targets,
      ...(entry.path ? { path: entry.path } : {}),
      server_tick,
    }),
  mobDespawned: ({ broadcaster, world_id, server_tick }, entry) =>
    broadcaster.mobDespawned({
      type: "mobDespawned",
      world: world_id,
      mob_id: entry.mob_id,
      mob_type_id: entry.mob_type_id,
      position: entry.position,
      reason: entry.reason,
      server_tick,
    }),
  skillsUpdated: (ctx, entry) => sendSkillsSnapshot(ctx, entry.uid),
};

export function broadcastCombatLog(ctx: IBroadcastContext, entries: readonly TCombatLogEntry[]): void {
  dispatchByKind(COMBAT_LOG_BROADCASTS, ctx, entries);
}
