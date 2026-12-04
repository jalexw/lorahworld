// spell-buff-effects.ts
//
// What a paid-for buff or aura does: lay its status effects on the caster
// alone, or on the caster and every living member of their party within
// its radius (a party walks on water together — see @/Parties), or start
// mending them all over time.
// Weaving buffs trains the spell's school by the seconds laid
// (`getEnchantmentExperience`); a party heal trains it by the health it
// will restore. Each logs a `spellEffect` so clients can show it.

import type { TCombatEntityRef } from "@/Combat/CombatEntityRef";
import type {
  SpellAuraBuffConfig,
  SpellAuraHealConfig,
  SpellDefinition,
  SpellSelfBuffConfig,
} from "@/Combat/Spell";
import { scaleSpellHealing } from "@/PlayerStats/stat-modifiers";
import {
  getEnchantmentExperience,
  getHealingExperience,
} from "@/SkillTrees/skill-experience";
import { grantSkillExperience } from "./apply-skill-actions";
import { healthRegenForFood, stackHealthRegen } from "./apply-consume-item";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import type { ISpellCaster } from "./spell-effects";
import { grantPlayerStatusEffects, type IStatusEffectCaster } from "./status-effects";
import { arePlayersInSameParty } from "./parties";

function effectCaster(caster: ISpellCaster, spell: SpellDefinition): IStatusEffectCaster {
  return {
    source: { kind: "player", uid: caster.uid },
    duration_multiplier: caster.modifiers.duration_multiplier,
    skill_tree_id: spell.skill_tree_id,
  };
}

function casterPosition(opts: ICombatSimulationOpts, uid: string): [number, number, number] | null {
  const position = opts.state.player_positions[uid]?.position;
  return position ? [position[0], position[1], position[2]] : null;
}

/**
 * The caster and every living member of their party standing within
 * `radius` of them (measured between their feet), the caster first. A
 * caster in no party reaches nobody else: an aura is shared with one's
 * party, never with strangers (or foes, where PvP is on).
 */
export function listPlayersInAura(
  opts: ICombatSimulationOpts,
  uid: string,
  radius: number,
): string[] {
  const center = casterPosition(opts, uid);
  if (!center) {
    return [];
  }
  const others: string[] = opts.livingPlayers.filter((other): boolean => {
    if (!arePlayersInSameParty(opts.state, uid, other)) {
      return false;
    }
    const position = opts.state.player_positions[other]?.position;
    return (
      !!position &&
      Math.hypot(position[0] - center[0], position[1] - center[1], position[2] - center[2]) <=
        radius
    );
  });
  return [uid, ...others];
}

function logSpellEffect(
  opts: ICombatSimulationOpts,
  spell: SpellDefinition,
  caster_uid: string,
  radius: number,
  targets: readonly string[],
): void {
  const position = casterPosition(opts, caster_uid);
  if (!position) {
    return;
  }
  opts.log({
    kind: "spellEffect",
    spell_id: spell.spell_id,
    caster: { kind: "player", uid: caster_uid },
    position,
    radius,
    targets: targets.map((uid): TCombatEntityRef => ({ kind: "player", uid })),
  });
}

/** Lay the spell's buffs on the caster. */
export function applySelfBuff(
  opts: ICombatSimulationOpts,
  caster: ISpellCaster,
  spell: SpellDefinition,
  buff: SpellSelfBuffConfig,
): void {
  const seconds: number = grantPlayerStatusEffects(
    opts,
    caster.uid,
    buff.effects,
    effectCaster(caster, spell),
  );
  grantSkillExperience(opts, caster.uid, spell.skill_tree_id, getEnchantmentExperience(seconds));
  logSpellEffect(opts, spell, caster.uid, 0, [caster.uid]);
}

/** Lay the spell's buffs on the caster and every living party member near them. */
export function applyAuraBuff(
  opts: ICombatSimulationOpts,
  caster: ISpellCaster,
  spell: SpellDefinition,
  aura: SpellAuraBuffConfig,
): void {
  const targets: string[] = listPlayersInAura(opts, caster.uid, aura.radius);
  let seconds = 0;
  for (const uid of targets) {
    seconds += grantPlayerStatusEffects(opts, uid, aura.effects, effectCaster(caster, spell));
  }
  grantSkillExperience(opts, caster.uid, spell.skill_tree_id, getEnchantmentExperience(seconds));
  logSpellEffect(opts, spell, caster.uid, aura.radius, targets);
}

/** Whether anyone the aura would reach is hurt (a party heal is refused otherwise). */
export function isAnyoneInAuraHurt(
  opts: ICombatSimulationOpts,
  uid: string,
  radius: number,
): boolean {
  return listPlayersInAura(opts, uid, radius).some((other): boolean => {
    const state = opts.state.player_states[other];
    return !!state && state.health > 0 && state.health < state.max_health;
  });
}

/**
 * Start mending the caster and every living party member near them over
 * the spell's duration — the regeneration food starts, stacked onto any
 * already running. Trains the school by what it will restore to each (what
 * they are missing, up to the spell's amount).
 */
export function applyAuraHeal(
  opts: ICombatSimulationOpts,
  caster: ISpellCaster,
  spell: SpellDefinition,
  aura: SpellAuraHealConfig,
): void {
  const amount: number =
    scaleSpellHealing(aura.heal_amount, caster.stats, spell.governing_stat) *
    caster.modifiers.healing_multiplier;
  if (!(amount > 0)) {
    return;
  }
  const targets: string[] = listPlayersInAura(opts, caster.uid, aura.radius);
  let restoring = 0;
  for (const uid of targets) {
    const playerState = opts.state.player_states[uid];
    if (!playerState || playerState.health <= 0) {
      continue;
    }
    playerState.health_regen = stackHealthRegen(
      playerState.health_regen,
      healthRegenForFood(
        { heal_amount: amount, heal_duration_seconds: aura.duration_seconds },
        opts.config.tickrate,
      ),
    );
    restoring += Math.min(amount, Math.max(0, playerState.max_health - playerState.health));
  }
  grantSkillExperience(opts, caster.uid, spell.skill_tree_id, getHealingExperience(restoring));
  logSpellEffect(opts, spell, caster.uid, aura.radius, targets);
}
