import type { ServerMobState } from "@/Combat/ServerMobState";
import type {
  IMobRangedAttack,
  MobTypeDefinition,
} from "@/Combat/MobType";
import type { ServerProjectileState } from "@/Combat/ServerProjectileState";
import { getSpellDefinition, getSpellProjectile } from "@/Combat/Spell";
import {
  SPELL_CAST_FORWARD_OFFSET,
  secondsToTicks,
} from "@/Combat/combat-constants";
import { getPlayerHitboxCenterHeight } from "@/Combat/character-metrics";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";

/**
 * A ranged mob's attack: launch its spell's projectile from its cast height
 * straight at the centre of the target player's hitbox, carrying the mob
 * type's `attack_damage`. The projectile flies, bursts and is drawn exactly
 * like a player's cast of the same spell — it just belongs to the mob, so
 * the mob itself can never be struck by it and the damage is credited to
 * the mob when it lands. Costs the mob nothing but its attack cooldown.
 */
export function launchMobProjectile(
  opts: ICombatSimulationOpts,
  mob: ServerMobState,
  definition: MobTypeDefinition,
  ranged: IMobRangedAttack,
  targetUid: string,
): void {
  const { state, config } = opts;
  const targetMovement = state.player_positions[targetUid];
  if (!targetMovement) {
    return;
  }
  const projectileConfig = getSpellProjectile(getSpellDefinition(ranged.spell_id));
  if (!projectileConfig) {
    throw new Error(
      `Mob '${definition.mob_type_id}' fires spell '${ranged.spell_id}', which launches no projectile`,
    );
  }
  const origin: [number, number, number] = [
    mob.position[0],
    mob.position[1] + ranged.cast_height,
    mob.position[2],
  ];
  const aimAt: [number, number, number] = [
    targetMovement.position[0],
    targetMovement.position[1] +
      getPlayerHitboxCenterHeight(state.player_appearances[targetUid]),
    targetMovement.position[2],
  ];
  const dx: number = aimAt[0] - origin[0];
  const dy: number = aimAt[1] - origin[1];
  const dz: number = aimAt[2] - origin[2];
  const length: number = Math.hypot(dx, dy, dz);
  if (length <= 0) {
    return;
  }
  const direction: [number, number, number] = [dx / length, dy / length, dz / length];
  const server_tick: number = state.server_tick;
  const projectile: ServerProjectileState = {
    projectile_id: crypto.randomUUID(),
    projectile_type_id: projectileConfig.projectile_type_id,
    owner: { kind: "mob", mob_id: mob.mob_id },
    position: [
      origin[0] + direction[0] * SPELL_CAST_FORWARD_OFFSET,
      origin[1] + direction[1] * SPELL_CAST_FORWARD_OFFSET,
      origin[2] + direction[2] * SPELL_CAST_FORWARD_OFFSET,
    ],
    velocity: [
      direction[0] * projectileConfig.speed,
      direction[1] * projectileConfig.speed,
      direction[2] * projectileConfig.speed,
    ],
    impact: { kind: "damage", amount: definition.attack_damage },
    hit_radius: projectileConfig.hit_radius,
    // Drawn at the spell's size: the Demon King's meteors are as great as a player's
    ...(projectileConfig.scale !== undefined ? { scale: projectileConfig.scale } : {}),
    spawned_at_tick: server_tick,
    expires_at_tick:
      server_tick +
      secondsToTicks(projectileConfig.lifetime_seconds, config.tickrate),
  };
  state.projectiles[projectile.projectile_id] = projectile;
  opts.log({ kind: "projectileSpawned", projectile: { ...projectile } });
}

export default launchMobProjectile;
