import type { CastSpellRequest } from "@/SocketEvents/CastSpellRequest";
import {
  getSpellDefinition,
  isSpellId,
  type SpellDefinition,
} from "@/Combat/Spell";
import { resolveSpellModifiers } from "@/Combat/spell-modifiers";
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

/**
 * Resolve one spell cast: check the focus can cast it, charge the caster
 * its mana, start their cast cooldown, and apply the spell's effect (see
 * spell-effects.ts) — launch its projectiles from just in front of them
 * along the aim direction, mend the caster's own wounds, at once or over
 * time, or grow a field of flowers on the grass around them
 * (flower-field.ts).
 *
 * The focus in the named inventory slot must be able to cast the spell for
 * this caster: its own spell (left or right click), or a spell of its
 * school the caster has learned and bound to it (`canItemCastSpell`, see
 * `@/ItemAbilities`). Casts from dead players, with anything else in the
 * slot, made before the cooldown elapses, the caster cannot afford,
 * self-heals cast at full health and flower fields cast with no open grass
 * in reach are ignored (the mana is kept).
 *
 * All of the spell's numbers come from the shared spell registry, scaled
 * by the caster's governing magic stat and then tuned by their passive
 * skills in the spell's school (`resolveSpellModifiers`: damage, healing,
 * mana cost, cooldown). A spawned projectile carries its impact, hit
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
  const modifiers = resolveSpellModifiers(skills, spell);
  const mana_cost: number = spell.mana_cost * modifiers.mana_cost_multiplier;
  if (playerState.mana < mana_cost) {
    return;
  }
  // Nothing to mend: keep the mana rather than burn it on nothing, the way
  // food is kept when eaten at full health
  if (
    (spell.effect.kind === "self_heal" || spell.effect.kind === "self_regen") &&
    playerState.health >= playerState.max_health
  ) {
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

  const caster: ISpellCaster = {
    uid,
    stats: getPlayerStatsForCombat(state, uid),
    modifiers,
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
    default: {
      const _exhaustive: never = spell.effect;
      void _exhaustive;
    }
  }
}

export default resolveSpellCast;
