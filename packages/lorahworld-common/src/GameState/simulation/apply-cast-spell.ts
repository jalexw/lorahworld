import type { CastSpellRequest } from "@/SocketEvents/CastSpellRequest";
import {
  getSpellDefinition,
  isSpellId,
  type SpellDefinition,
} from "@/Combat/Spell";
import { getSpellRecastSeconds, resolveSpellModifiers } from "@/Combat/spell-modifiers";
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import { getPlayerStatRatio } from "@/PlayerStats/stat-modifiers";
import { secondsToTicks } from "@/Combat/combat-constants";
import { canItemCastSpell } from "@/ItemAbilities/item-ability-options";
import isValidUuid from "@/isValidUuid";
import isPlayerAlive from "../isPlayerAlive";
import {
  getPlayerSkillsForCombat,
  getPlayerStatsForCombat,
  type ICombatSimulationOpts,
} from "./combat-simulation-opts";
import {
  applySelfHeal,
  applySelfRegen,
  launchSpellProjectiles,
  type ISpellCaster,
} from "./spell-effects";
import { listFlowerFieldCells } from "./flower-field-cells";
import { growFlowerField } from "./flower-field";
import { applyAuraBuff, applyAuraHeal, applySelfBuff } from "./spell-buff-effects";
import { resolveAreaStrike } from "./spell-area-strike";
import { resolveChainStrike } from "./spell-chain-strike";
import { resolveBlink } from "./spell-blink";
import { growCropsAround } from "./spell-grow-crops";
import { resolveConeStrike } from "./spell-cone-strike";
import { laySpellZone } from "./spell-zones";
import { resolveSkyBarrage } from "./spell-sky-barrage";
import { isSpellCastPointless } from "./spell-cast-gates";

/**
 * Resolve one spell cast: check the focus can cast it, charge the caster
 * its mana, start their cast cooldown (and the spell's own recast, if it
 * has one), and apply the spell's effect (see spell-effects.ts) — launch
 * its projectiles from just in front of them along the aim direction, mend
 * the caster's own wounds, at once or over time, grow a field of flowers
 * on the grass around them (flower-field.ts), lay buffs on them or their
 * party, mend the party over time (spell-buff-effects.ts), strike every
 * mob round the point they aim at (spell-area-strike.ts), chain a bolt
 * from mob to mob (spell-chain-strike.ts), blink them along their aim
 * (spell-blink.ts), ripen the crops round them (spell-grow-crops.ts),
 * breathe a cone in front of them (spell-cone-strike.ts), lay a lingering
 * zone (spell-zones.ts) or call projectiles down from the sky
 * (spell-sky-barrage.ts).
 *
 * The focus in the named inventory slot must be able to cast the spell for
 * this caster: its own spell (left or right click), or a spell of its
 * school the caster has learned and bound to it (`canItemCastSpell`, see
 * `@/ItemAbilities`). Casts from dead players, with anything else in the
 * slot, made before the cooldown (or the spell's recast) elapses, the
 * caster cannot afford, self-heals cast at full health, party heals with
 * nobody hurt in reach, chains with no mob along the aim, growth spells
 * with nothing growing in reach and flower fields cast with no open grass
 * in reach are ignored (the mana is kept).
 *
 * All of the spell's numbers come from the shared spell registry, scaled
 * by the caster's governing magic stat and then tuned by their passive
 * skills in the spell's school and the focus's form — a wand quicker but
 * softer than a staff (`resolveSpellModifiers`: damage, healing, mana
 * cost, cooldown, effect duration). A spawned projectile carries its impact, hit
 * radius and school, so the flight simulation never needs to know who cast
 * it.
 *
 * A malformed request throws (the caller validated it against the wire
 * schema); an ineffective cast is simply ignored.
 */
export function resolveSpellCast(
  opts: ICombatSimulationOpts,
  cast: CastSpellRequest,
): void {
  const { state, config } = opts;
  if (cast.type !== "castSpell") {
    throw new TypeError(
      "Invalid request instance for spell cast! type !== 'castSpell'",
    );
  }
  const uid: string = cast.uid;
  if (!isValidUuid(uid)) {
    throw new TypeError("Invalid user ID for spell cast!");
  }
  if (!isSpellId(cast.spell_id)) {
    throw new TypeError(`Unknown spell to cast: '${String(cast.spell_id)}'`);
  }
  if (!Number.isInteger(cast.inventory_slot)) {
    throw new TypeError("Expected the inventory slot of the focus casting the spell!");
  }
  if (!isPlayerAlive(state, uid)) {
    return;
  }
  const playerState = state.player_states[uid];
  const movementData = state.player_positions[uid];
  if (!playerState || !movementData) {
    return;
  }
  const skills = getPlayerSkillsForCombat(state, uid);
  const focus = state.player_inventories[uid]?.slots[cast.inventory_slot] ?? null;
  if (!focus || !canItemCastSpell(focus, cast.spell_id, skills)) {
    return;
  }
  const spell: SpellDefinition = getSpellDefinition(cast.spell_id);
  const server_tick: number = state.server_tick;
  if (
    typeof playerState.cast_ready_tick === "number" &&
    server_tick < playerState.cast_ready_tick
  ) {
    return;
  }
  const recast_tick: number | undefined = playerState.spell_recast_ticks?.[spell.spell_id];
  if (typeof recast_tick === "number" && server_tick < recast_tick) {
    return;
  }
  const spell_focus = getItemTypeDefinition(focus.item_type_id).spell_focus ?? null;
  const modifiers = resolveSpellModifiers(skills, spell, spell_focus);
  const mana_cost: number = spell.mana_cost * modifiers.mana_cost_multiplier;
  if (playerState.mana < mana_cost) {
    return;
  }
  // A cast that would do nothing (nobody to mend, nothing to strike or
  // grow) keeps its mana
  if (isSpellCastPointless(opts, uid, cast, spell)) {
    return;
  }
  // Nowhere to grow: a flower field with no open, level grass in reach
  // keeps its mana too
  const flowerFieldCells =
    spell.effect.kind === "flower_field"
      ? listFlowerFieldCells(state, config.chunk_size, movementData.position, spell.effect.radius)
      : null;
  if (flowerFieldCells && flowerFieldCells.length === 0) {
    return;
  }
  playerState.mana -= mana_cost;
  playerState.cast_ready_tick =
    server_tick +
    secondsToTicks(spell.cooldown_seconds * modifiers.cooldown_multiplier, config.tickrate);
  const recast_seconds: number = getSpellRecastSeconds(spell, skills, spell_focus);
  if (recast_seconds > 0) {
    playerState.spell_recast_ticks = {
      ...playerState.spell_recast_ticks,
      [spell.spell_id]: server_tick + secondsToTicks(recast_seconds, config.tickrate),
    };
  }

  const stats = getPlayerStatsForCombat(state, uid);
  const caster: ISpellCaster = {
    uid,
    stats,
    // The governing stat stretches the effects a spell lays, as it scales
    // its damage and healing
    modifiers: {
      ...modifiers,
      duration_multiplier:
        modifiers.duration_multiplier * getPlayerStatRatio(stats, spell.governing_stat),
    },
  };
  switch (spell.effect.kind) {
    case "projectile":
      launchSpellProjectiles(opts, caster, cast, spell, spell.effect);
      return;
    case "self_heal":
      applySelfHeal(opts, caster, spell, spell.effect);
      return;
    case "self_regen":
      applySelfRegen(opts, caster, spell, spell.effect);
      return;
    case "flower_field":
      growFlowerField(opts, uid, spell.effect, flowerFieldCells ?? []);
      return;
    case "self_buff":
      applySelfBuff(opts, caster, spell, spell.effect);
      return;
    case "aura_buff":
      applyAuraBuff(opts, caster, spell, spell.effect);
      return;
    case "aura_heal":
      applyAuraHeal(opts, caster, spell, spell.effect);
      return;
    case "area_strike":
      resolveAreaStrike(opts, caster, cast, spell, spell.effect);
      return;
    case "chain_strike":
      resolveChainStrike(opts, caster, cast, spell, spell.effect);
      return;
    case "blink":
      resolveBlink(opts, caster, cast, spell, spell.effect);
      return;
    case "grow_crops":
      growCropsAround(opts, uid, spell, spell.effect);
      return;
    case "cone_strike":
      resolveConeStrike(opts, caster, cast, spell, spell.effect);
      return;
    case "zone":
      laySpellZone(opts, caster, cast, spell, spell.effect);
      return;
    case "sky_barrage":
      resolveSkyBarrage(opts, caster, cast, spell, spell.effect);
      return;
    default: {
      const _exhaustive: never = spell.effect;
      void _exhaustive;
    }
  }
}

export default resolveSpellCast;
