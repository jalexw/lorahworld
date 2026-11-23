// spell-payload-summary.ts
//
// What a spell's cast does, in the few words the skills dialog, the
// abilities panel, the ability bar and the wiki's foci quote after its mana
// and cooldown: "3 × 12 damage", "party in 6: Water Walking 30 s",
// "55 damage where you aim (3.5 radius), Burning 4 s". Pure.

import {
  getSpellProjectileCount,
  type ProjectileImpact,
  type SpellDefinition,
  type SpellZoneConfig,
} from "@lorahworld/common/Combat";
import {
  getStatusEffectDefinition,
  type IStatusEffectGrant,
} from "@lorahworld/common/StatusEffects";

/** A number as the summaries print it: whole, or to one decimal ("3.5"). */
export function formatSummaryNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, "");
}

const formatNumber = formatSummaryNumber;

/** The effects a spell lays, e.g. "Haste 15 s" or "Bound 4 s". */
export function describeStatusGrants(grants: readonly IStatusEffectGrant[]): string {
  return grants
    .map(
      (grant) =>
        `${getStatusEffectDefinition(grant.effect_id).display_name} ${formatNumber(grant.duration_seconds)} s`,
    )
    .join(", ");
}

/** ", Burning 4 s" — the debuffs riding on a strike, or nothing. */
function describeRiders(effects: readonly IStatusEffectGrant[] | undefined): string {
  return effects && effects.length > 0 ? `, ${describeStatusGrants(effects)}` : "";
}

/** A projectile's hit: "12 damage" (and what rides on it), "10 healing", or a buff for an ally. */
function describeImpact(impact: ProjectileImpact, count: number): { amount: string; riders: string } {
  if (impact.kind === "buff") {
    return { amount: `an ally: ${describeStatusGrants(impact.effects)}`, riders: "" };
  }
  const amount = `${formatNumber(impact.amount)} ${impact.kind === "damage" ? "damage" : "healing"}`;
  const riders: string =
    impact.kind === "damage"
      ? [
          impact.drain ? `, drains ${Math.round(impact.drain * 100)}%` : "",
          describeRiders(impact.effects),
        ].join("")
      : "";
  return { amount: count > 1 ? `${count} × ${amount}` : amount, riders };
}

/** "each second", "every 2 s" — how often a zone pulses. */
function describePulse(pulse_seconds: number): string {
  return pulse_seconds === 1 ? "each second" : `every ${formatNumber(pulse_seconds)} s`;
}

/**
 * A lingering zone: "9 damage each second for 6 s where you aim (3.5
 * radius), Burning 2 s", "heals 6 each second for 10 s where you aim (4.5
 * radius)".
 */
function describeZone(zone: SpellZoneConfig): string {
  const pulse: string = [
    zone.damage ? `${formatNumber(zone.damage)} damage` : "",
    zone.heal ? `heals ${formatNumber(zone.heal)}` : "",
  ]
    .filter((part) => part.length > 0)
    .join(", ");
  const where: string = zone.target === "caster" ? "around you" : "where you aim";
  const timing = `${describePulse(zone.pulse_seconds)} for ${formatNumber(zone.duration_seconds)} s ${where} (${formatNumber(zone.radius)} radius)`;
  if (!pulse) {
    return `${describeStatusGrants(zone.effects ?? [])} ${timing}`;
  }
  return `${pulse} ${timing}${describeRiders(zone.effects)}`;
}

/**
 * What a spell's cast does, e.g. "3 × 12 damage", "heals you 60 over 6 s",
 * "up to 18 flowers", "Haste 15 s", "party in 6: Water Walking 30 s",
 * "55 damage where you aim (3.5 radius), Burning 4 s", "22 damage in a cone
 * (6 range, 52° wide), Burning 3 s" or "10 × 16 damage from the sky where
 * you aim (4.5 radius)".
 */
export function describeSpellPayload(spell: SpellDefinition): string {
  const { effect } = spell;
  switch (effect.kind) {
    case "projectile": {
      const { amount, riders } = describeImpact(effect.impact, getSpellProjectileCount(effect));
      return `${amount}${riders}`;
    }
    case "self_heal":
      return `heals you ${formatNumber(effect.heal_amount)}`;
    case "self_regen":
      return `heals you ${formatNumber(effect.heal_amount)} over ${formatNumber(effect.duration_seconds)} s`;
    case "flower_field":
      return `up to ${formatNumber(effect.max_flowers)} flowers`;
    case "self_buff":
      return describeStatusGrants(effect.effects);
    case "aura_buff":
      return `party in ${formatNumber(effect.radius)}: ${describeStatusGrants(effect.effects)}`;
    case "aura_heal":
      return `party in ${formatNumber(effect.radius)}: heals ${formatNumber(effect.heal_amount)} over ${formatNumber(effect.duration_seconds)} s`;
    case "area_strike": {
      const where: string = effect.target === "caster" ? "around you" : "where you aim";
      const knockback: string = effect.knockback
        ? `, knocked back ${formatNumber(effect.knockback)}`
        : "";
      const pull: string = effect.pull ? `, drags mobs in ${formatNumber(effect.pull)} blocks` : "";
      return `${formatNumber(effect.damage)} damage ${where} (${formatNumber(effect.radius)} radius)${knockback}${pull}${describeRiders(effect.effects)}`;
    }
    case "chain_strike":
      return `${formatNumber(effect.damage)} damage, leaps to ${formatNumber(effect.jumps)} more${describeRiders(effect.effects)}`;
    case "cone_strike": {
      const width: number = Math.round((effect.half_angle_radians * 2 * 180) / Math.PI);
      const knockback: string = effect.knockback
        ? `, knocked back ${formatNumber(effect.knockback)}`
        : "";
      return `${formatNumber(effect.damage)} damage in a cone (${formatNumber(effect.range)} range, ${width}° wide)${knockback}${describeRiders(effect.effects)}`;
    }
    case "zone":
      return describeZone(effect);
    case "sky_barrage": {
      const { amount, riders } = describeImpact(effect.impact, effect.count);
      return `${amount} from the sky where you aim (${formatNumber(effect.radius)} radius)${riders}`;
    }
    case "blink": {
      const teleport = `teleports you up to ${formatNumber(effect.distance)} blocks`;
      const { strike } = effect;
      return strike
        ? `${teleport}, strikes every mob within ${formatNumber(strike.radius)} blocks of its path for ${formatNumber(strike.damage)}${describeRiders(strike.effects)}`
        : teleport;
    }
    case "grow_crops":
      return `crops in ${formatNumber(effect.radius)} grow ${formatNumber(effect.stages)} stage${effect.stages === 1 ? "" : "s"}`;
  }
}
