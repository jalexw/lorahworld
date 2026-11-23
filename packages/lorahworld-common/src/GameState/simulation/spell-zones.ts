// spell-zones.ts
//
// Lingering spell zones (Wildfire, Quicksand, Sacred Grove): laid by a
// cast where the caster aims or at their feet, with the caster's numbers
// fixed in them, then pulsed by the simulation every `pulse_ticks` until
// they are gone — each pulse wounding every mob inside (and laying the
// zone's debuffs on the survivors) and mending every living player inside,
// training the school of whoever laid it. A zone lasts through its caster
// falling, but goes with them when they leave the world.

import type { TCombatEntityRef } from "@/Combat/CombatEntityRef";
import type { ServerSpellZoneState } from "@/Combat/ServerSpellZoneState";
import type { SpellDefinition, SpellZoneConfig } from "@/Combat/Spell";
import { secondsToTicks } from "@/Combat/combat-constants";
import { scaleSpellDamage, scaleSpellHealing } from "@/PlayerStats/stat-modifiers";
import { getHealingExperience } from "@/SkillTrees/skill-experience";
import { healPlayer } from "./apply-healing";
import { grantSkillExperience } from "./apply-skill-actions";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { findSpellTargetPoint, listMobsInStrike } from "./spell-area-strike";
import type { ISpellCaster } from "./spell-effects";
import { strikeMobWithSpell } from "./spell-mob-hit";

type TVector3 = [number, number, number];

/** How far above or below a zone's floor a player still stands in it. */
export const SPELL_ZONE_HEIGHT = 2.5 as const satisfies number;

/** The living players standing in `zone` (feet within its radius and height). */
export function listPlayersInZone(
  opts: Pick<ICombatSimulationOpts, "state" | "livingPlayers">,
  zone: Pick<ServerSpellZoneState, "position" | "radius">,
): string[] {
  return opts.livingPlayers.filter((uid): boolean => {
    const feet = opts.state.player_positions[uid]?.position;
    return (
      !!feet &&
      Math.hypot(feet[0] - zone.position[0], feet[2] - zone.position[2]) <= zone.radius &&
      Math.abs(feet[1] - zone.position[1]) <= SPELL_ZONE_HEIGHT
    );
  });
}

/**
 * Lay the spell's zone: where the caster aims (or at their feet), its
 * damage and healing scaled by their stat and skills and its debuffs
 * stretched by them, its first pulse due this very tick. Logs a
 * `spellEffect` at its heart.
 */
export function laySpellZone(
  opts: ICombatSimulationOpts,
  caster: ISpellCaster,
  aim: { yaw: number; pitch: number },
  spell: SpellDefinition,
  zoneConfig: SpellZoneConfig,
): ServerSpellZoneState | null {
  const { state, config } = opts;
  const point: TVector3 | null = findSpellTargetPoint(
    opts,
    caster.uid,
    aim,
    zoneConfig.target,
    zoneConfig.range,
  );
  if (!point) {
    return null;
  }
  const zone: ServerSpellZoneState = {
    zone_id: crypto.randomUUID(),
    spell_id: spell.spell_id,
    owner_uid: caster.uid,
    skill_tree_id: spell.skill_tree_id,
    position: point,
    radius: zoneConfig.radius,
    pulse_ticks: Math.max(1, secondsToTicks(zoneConfig.pulse_seconds, config.tickrate)),
    next_pulse_tick: state.server_tick,
    expires_tick: state.server_tick + secondsToTicks(zoneConfig.duration_seconds, config.tickrate),
    ...(zoneConfig.damage
      ? {
          damage:
            scaleSpellDamage(zoneConfig.damage, caster.stats, spell.governing_stat) *
            caster.modifiers.damage_multiplier,
        }
      : {}),
    ...(zoneConfig.effects
      ? {
          effects: zoneConfig.effects.map((grant) => ({
            ...grant,
            duration_seconds: grant.duration_seconds * caster.modifiers.duration_multiplier,
          })),
        }
      : {}),
    ...(zoneConfig.heal
      ? {
          heal:
            scaleSpellHealing(zoneConfig.heal, caster.stats, spell.governing_stat) *
            caster.modifiers.healing_multiplier,
        }
      : {}),
  };
  state.spell_zones = { ...state.spell_zones, [zone.zone_id]: zone };
  opts.log({
    kind: "spellEffect",
    spell_id: spell.spell_id,
    caster: { kind: "player", uid: caster.uid },
    position: [...point],
    radius: zone.radius,
    targets: [],
  });
  return zone;
}

/** One pulse of `zone`: wound the mobs inside, mend the players inside. */
export function pulseSpellZone(opts: ICombatSimulationOpts, zone: ServerSpellZoneState): void {
  if (zone.damage || zone.effects) {
    for (const mob_id of listMobsInStrike(opts.state, zone.position, zone.radius)) {
      strikeMobWithSpell(opts, mob_id, {
        caster_uid: zone.owner_uid,
        skill_tree_id: zone.skill_tree_id,
        damage: zone.damage ?? 0,
        ...(zone.effects ? { effects: zone.effects } : {}),
        duration_multiplier: 1,
      });
    }
  }
  if (zone.heal) {
    const source: TCombatEntityRef = { kind: "player", uid: zone.owner_uid };
    let restored = 0;
    for (const uid of listPlayersInZone(opts, zone)) {
      restored += healPlayer(opts, uid, zone.heal, source);
    }
    grantSkillExperience(opts, zone.owner_uid, zone.skill_tree_id, getHealingExperience(restored));
  }
}

/**
 * One tick of every zone in the world: pulse the ones due, drop the ones
 * whose time is up or whose caster has left.
 */
export function advanceSpellZones(opts: ICombatSimulationOpts): void {
  const { state } = opts;
  const zones = state.spell_zones;
  if (!zones) {
    return;
  }
  for (const zone of Object.values(zones)) {
    if (state.server_tick >= zone.expires_tick || !state.users.includes(zone.owner_uid)) {
      delete zones[zone.zone_id];
      continue;
    }
    if (state.server_tick < zone.next_pulse_tick) {
      continue;
    }
    pulseSpellZone(opts, zone);
    zone.next_pulse_tick = state.server_tick + zone.pulse_ticks;
  }
  if (Object.keys(zones).length === 0) {
    delete state.spell_zones;
  }
}

export default advanceSpellZones;
