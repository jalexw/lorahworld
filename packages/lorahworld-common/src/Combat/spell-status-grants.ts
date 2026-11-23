// spell-status-grants.ts
//
// Every status effect a spell lays, whatever kind of spell it is — a
// buff's, an aura's, a strike's, a breath's, a zone's, a barrage's
// projectiles', a storm step's — for the wiki, the HUD's summaries and the
// tests that insist each effect is laid by something.

import type { IStatusEffectGrant } from "@/StatusEffects/StatusEffectGrant";
import type { SpellDefinition } from "./spells/SpellDefinition";

/** Every status effect `spell` lays, in the order its definition lists them. */
export function listSpellStatusGrants(spell: SpellDefinition): readonly IStatusEffectGrant[] {
  const { effect } = spell;
  switch (effect.kind) {
    case "self_buff":
    case "aura_buff":
      return effect.effects;
    case "area_strike":
    case "chain_strike":
    case "cone_strike":
    case "zone":
      return effect.effects ?? [];
    case "projectile":
    case "sky_barrage":
      return effect.impact.kind === "heal" ? [] : (effect.impact.effects ?? []);
    case "blink":
      return effect.strike?.effects ?? [];
    case "self_heal":
    case "self_regen":
    case "flower_field":
    case "aura_heal":
    case "grow_crops":
      return [];
    default: {
      const _exhaustive: never = effect;
      return _exhaustive;
    }
  }
}

export default listSpellStatusGrants;
