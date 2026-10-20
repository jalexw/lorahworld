// projectile-impact.ts
//
// What a projectile does to what it strikes (simulate-projectiles.ts finds
// the strike): wound it — laying any debuffs on a mob that survives, and
// mending a draining projectile's owner by its share —, mend it, or lay
// buffs on a player; and what a missed arrow leaves on the ground.

import type { TCombatEntityRef } from "@/Combat/CombatLogEntry";
import type { ServerProjectileState } from "@/Combat/ServerProjectileState";
import {
  getEnchantmentExperience,
  getHealingExperience,
  getMobHitExperience,
} from "@/SkillTrees/skill-experience";
import { damageMob, damagePlayer } from "./apply-damage";
import { healMob, healPlayer } from "./apply-healing";
import { grantSkillExperience } from "./apply-skill-actions";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { spawnDroppedItem } from "./dropped-items";
import {
  grantMobStatusEffects,
  grantPlayerStatusEffects,
  type IStatusEffectCaster,
} from "./status-effects";

/** Who launched a projectile, as the effects it lays are credited (already stretched at the cast). */
function projectileEffectCaster(projectile: ServerProjectileState): IStatusEffectCaster {
  return {
    source: projectile.owner,
    duration_multiplier: 1,
    ...(projectile.skill_tree_id ? { skill_tree_id: projectile.skill_tree_id } : {}),
  };
}

/**
 * Mend a draining projectile's owner (a player) by `amount`, training its
 * school by what that restored.
 */
function drainToOwner(
  opts: ICombatSimulationOpts,
  projectile: ServerProjectileState,
  amount: number,
): void {
  const owner = projectile.owner;
  if (owner.kind !== "player" || !(amount > 0)) {
    return;
  }
  const restored: number = healPlayer(opts, owner.uid, amount, owner);
  if (projectile.skill_tree_id) {
    grantSkillExperience(opts, owner.uid, projectile.skill_tree_id, getHealingExperience(restored));
  }
}

/**
 * Land a projectile's impact on the entity it struck: its damage (and any
 * debuffs it lays on a mob that survives), its healing, or its buffs (on a
 * player — a buffing projectile never strikes a mob).
 */
export function applyProjectileImpact(
  opts: ICombatSimulationOpts,
  projectile: ServerProjectileState,
  target: TCombatEntityRef,
): void {
  const source: TCombatEntityRef = projectile.owner;
  const { impact } = projectile;
  switch (impact.kind) {
    case "damage":
      if (target.kind === "mob") {
        const result = damageMob(opts, target.mob_id, impact.amount, source);
        if (result && !result.killed && impact.effects) {
          grantMobStatusEffects(opts, target.mob_id, impact.effects, projectileEffectCaster(projectile));
        }
        // A draining projectile mends its owner by its share of the wound,
        // training its school by that healing rather than the damage
        if (result && impact.drain) {
          drainToOwner(opts, projectile, result.dealt * impact.drain);
          return;
        }
        // A projectile that trains a skill tree (an arrow: archery; a
        // fireball: fire magic) earns its owner the hit's experience — mobs
        // only, so two players cannot farm levels off each other
        if (result && projectile.skill_tree_id && source.kind === "player") {
          grantSkillExperience(
            opts,
            source.uid,
            projectile.skill_tree_id,
            getMobHitExperience({
              damage_dealt: result.dealt,
              killed: result.killed,
              mob_max_health: result.max_health,
            }),
          );
        }
      } else {
        const before: number = opts.state.player_states[target.uid]?.health ?? 0;
        damagePlayer(opts, target.uid, impact.amount, source);
        if (impact.drain) {
          const after: number = opts.state.player_states[target.uid]?.health ?? 0;
          drainToOwner(opts, projectile, Math.max(0, before - after) * impact.drain);
        }
      }
      return;
    case "heal":
      if (target.kind === "mob") {
        healMob(opts, target.mob_id, impact.amount, source);
      } else {
        const restored: number = healPlayer(opts, target.uid, impact.amount, source);
        // A healing projectile that trains a tree (a healing orb: life
        // magic) earns its owner the health it restored to a player —
        // healing a mob earns nothing
        if (projectile.skill_tree_id && source.kind === "player") {
          grantSkillExperience(
            opts,
            source.uid,
            projectile.skill_tree_id,
            getHealingExperience(restored),
          );
        }
      }
      return;
    case "buff": {
      if (target.kind !== "player") {
        return;
      }
      const seconds: number = grantPlayerStatusEffects(
        opts,
        target.uid,
        impact.effects,
        projectileEffectCaster(projectile),
      );
      // Enchanting a player trains the school (mobs are never buffed)
      if (projectile.skill_tree_id && source.kind === "player") {
        grantSkillExperience(
          opts,
          source.uid,
          projectile.skill_tree_id,
          getEnchantmentExperience(seconds),
        );
      }
      return;
    }
    default: {
      const _exhaustive: never = impact;
      void _exhaustive;
    }
  }
}

/**
 * A projectile that leaves an item where it strikes the ground (a missed
 * arrow) drops it there for anyone to pick up. Without an inventory log to
 * announce it on (a combat-only test), it simply vanishes.
 */
export function leaveProjectileDrop(
  opts: ICombatSimulationOpts,
  projectile: ServerProjectileState,
  position: [number, number, number],
): void {
  if (!projectile.drop_item_type_id || !opts.logInventory) {
    return;
  }
  spawnDroppedItem(
    {
      state: opts.state,
      config: opts.config,
      logger: opts.logger,
      livingPlayers: opts.livingPlayers,
      log: opts.logInventory,
    },
    {
      item_type_id: projectile.drop_item_type_id,
      quantity: 1,
      position,
      velocity: [0, 0, 0],
      origin: "projectile",
      ...(projectile.owner.kind === "player"
        ? { dropped_by_uid: projectile.owner.uid }
        : {}),
    },
  );
}
