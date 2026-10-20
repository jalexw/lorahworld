// spell-effects.ts
//
// What a paid-for cast does, one function per `SpellEffect` kind: launch
// the spell's projectiles, mend the caster at once, or start mending them
// over time. The amounts are the registry's, scaled by the caster's
// governing stat and then by their skills in the spell's school
// (`ISpellModifiers`); healing the caster trains the school here, while a
// projectile carries the school and trains it where it lands
// (simulate-projectiles.ts).

import type {
  ProjectileImpact,
  ServerProjectileState,
} from "@/Combat/ServerProjectileState";
import {
  getSpellProjectileCount,
  type SpellDefinition,
  type SpellProjectileConfig,
  type SpellSelfHealConfig,
  type SpellSelfRegenConfig,
} from "@/Combat/Spell";
import type { ISpellModifiers } from "@/Combat/spell-modifiers";
import { secondsToTicks } from "@/Combat/combat-constants";
import { aimDirection, getFanYawOffsets } from "@/Combat/combat-math";
import type { PlayerStats } from "@/PlayerStats/PlayerStatsSchema";
import {
  scaleSpellDamage,
  scaleSpellHealing,
} from "@/PlayerStats/stat-modifiers";
import { getHealingExperience } from "@/SkillTrees/skill-experience";
import type { IStatusEffectGrant } from "@/StatusEffects/StatusEffectGrant";
import { healPlayer } from "./apply-healing";
import { grantSkillExperience } from "./apply-skill-actions";
import { healthRegenForFood, stackHealthRegen } from "./apply-consume-item";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import {
  clampAimPitch,
  getPlayerProjectileOrigin,
  sanitizeAimYaw,
} from "./player-projectile-origin";

/** Who cast the spell and how strongly: the caster's stats and school skills. */
export interface ISpellCaster {
  uid: string;
  stats: PlayerStats;
  modifiers: ISpellModifiers;
}

/** A healing amount as this caster restores it. */
function scaleHealing(amount: number, spell: SpellDefinition, caster: ISpellCaster): number {
  return (
    scaleSpellHealing(amount, caster.stats, spell.governing_stat) *
    caster.modifiers.healing_multiplier
  );
}

/** Status effects as this caster lays them: each duration stretched by their skills. */
function stretchGrants(
  grants: readonly IStatusEffectGrant[],
  caster: ISpellCaster,
): IStatusEffectGrant[] {
  return grants.map((grant) => ({
    ...grant,
    duration_seconds: grant.duration_seconds * caster.modifiers.duration_multiplier,
  }));
}

/**
 * The impact a projectile carries: the spell's base amount scaled for this
 * caster, and the durations of any effects it lays stretched by their
 * skills.
 */
export function scaleSpellImpact(
  impact: ProjectileImpact,
  spell: SpellDefinition,
  caster: ISpellCaster,
): ProjectileImpact {
  switch (impact.kind) {
    case "damage":
      return {
        kind: "damage",
        amount:
          scaleSpellDamage(impact.amount, caster.stats, spell.governing_stat) *
          caster.modifiers.damage_multiplier,
        ...(impact.effects ? { effects: stretchGrants(impact.effects, caster) } : {}),
        ...(impact.drain ? { drain: impact.drain } : {}),
      };
    case "heal":
      return { kind: "heal", amount: scaleHealing(impact.amount, spell, caster) };
    case "buff":
      return { kind: "buff", effects: stretchGrants(impact.effects, caster) };
    default: {
      const _exhaustive: never = impact;
      return _exhaustive;
    }
  }
}

/**
 * Launch the spell's projectiles from the caster's chest along the aim —
 * one, or a fan of `count` spread evenly across `spread_radians` of yaw —
 * each stamped with the scaled impact and the school it trains.
 */
export function launchSpellProjectiles(
  opts: ICombatSimulationOpts,
  caster: ISpellCaster,
  aim: { yaw: number; pitch: number },
  spell: SpellDefinition,
  projectileConfig: SpellProjectileConfig,
): void {
  const { state, config } = opts;
  const server_tick: number = state.server_tick;
  const yaw: number = sanitizeAimYaw(aim.yaw);
  const pitch: number = clampAimPitch(aim.pitch);
  const impact: ProjectileImpact = scaleSpellImpact(projectileConfig.impact, spell, caster);
  const gravity: number = projectileConfig.gravity ?? 0;
  const scale: number = projectileConfig.scale ?? 1;
  const offsets: number[] = getFanYawOffsets(
    getSpellProjectileCount(projectileConfig),
    projectileConfig.spread_radians,
  );
  for (const offset of offsets) {
    const direction: [number, number, number] = aimDirection(yaw + offset, pitch);
    // The cast leaves the caster's chest, at a height proportional to how
    // tall their character actually is (the appearance's height scale)
    const origin = getPlayerProjectileOrigin(state, caster.uid, direction);
    if (!origin) {
      return;
    }
    const projectile: ServerProjectileState = {
      projectile_id: crypto.randomUUID(),
      projectile_type_id: projectileConfig.projectile_type_id,
      owner: { kind: "player", uid: caster.uid },
      position: origin,
      velocity: [
        direction[0] * projectileConfig.speed,
        direction[1] * projectileConfig.speed,
        direction[2] * projectileConfig.speed,
      ],
      impact: { ...impact },
      hit_radius: projectileConfig.hit_radius,
      ...(gravity > 0 ? { gravity } : {}),
      ...(scale !== 1 ? { scale } : {}),
      skill_tree_id: spell.skill_tree_id,
      spawned_at_tick: server_tick,
      expires_at_tick:
        server_tick + secondsToTicks(projectileConfig.lifetime_seconds, config.tickrate),
    };
    state.projectiles[projectile.projectile_id] = projectile;
    opts.log({ kind: "projectileSpawned", projectile: { ...projectile } });
  }
}

/** Mend the caster at once; what it restores trains the school. */
export function applySelfHeal(
  opts: ICombatSimulationOpts,
  caster: ISpellCaster,
  spell: SpellDefinition,
  selfHeal: SpellSelfHealConfig,
): void {
  const restored: number = healPlayer(
    opts,
    caster.uid,
    scaleHealing(selfHeal.heal_amount, spell, caster),
    { kind: "player", uid: caster.uid },
  );
  grantSkillExperience(opts, caster.uid, spell.skill_tree_id, getHealingExperience(restored));
}

/**
 * Start mending the caster over the spell's duration — the health
 * regeneration effect food starts, stacked onto any already running. The
 * school is trained up front for the health it will restore (what the
 * caster is missing, up to the spell's amount).
 */
export function applySelfRegen(
  opts: ICombatSimulationOpts,
  caster: ISpellCaster,
  spell: SpellDefinition,
  selfRegen: SpellSelfRegenConfig,
): void {
  const playerState = opts.state.player_states[caster.uid];
  if (!playerState) {
    return;
  }
  const amount: number = scaleHealing(selfRegen.heal_amount, spell, caster);
  if (!(amount > 0)) {
    return;
  }
  playerState.health_regen = stackHealthRegen(
    playerState.health_regen,
    healthRegenForFood(
      { heal_amount: amount, heal_duration_seconds: selfRegen.duration_seconds },
      opts.config.tickrate,
    ),
  );
  const missing: number = Math.max(0, playerState.max_health - playerState.health);
  grantSkillExperience(
    opts,
    caster.uid,
    spell.skill_tree_id,
    getHealingExperience(Math.min(amount, missing)),
  );
}
