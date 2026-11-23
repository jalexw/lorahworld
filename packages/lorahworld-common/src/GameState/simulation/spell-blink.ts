// spell-blink.ts
//
// Blink: the caster is carried up to the spell's distance along their aim
// (level — the pitch is ignored) in one instant, through the world exactly
// as they would walk it — in short sub-steps of the movement collision, so
// a wall stops them short, a ledge they could step up is stepped up, a
// gentle slope down is followed, and over a drop they are left in the air
// to fall. Their velocity is cleared; the client's prediction is corrected
// by the next movement broadcast (a jump this long snaps rather than
// glides — see `physics/PredictionSmoothing.ts`). A blink with a strike
// (Storm Step) wounds every mob along the line the caster streaked.

import type { TCombatEntityRef } from "@/Combat/CombatEntityRef";
import { getMobTypeDefinition } from "@/Combat/MobType";
import type { SpellBlinkConfig, SpellDefinition, SpellPathStrike } from "@/Combat/Spell";
import { distancePointToSegment } from "@/Combat/combat-math";
import { scaleSpellDamage } from "@/PlayerStats/stat-modifiers";
import type { ILorahworldServerGameState } from "../game-state-schema";
import { getSpellCastHeight } from "@/Combat/character-metrics";
import { getPlayerCollisionBody } from "@/player/character-metrics";
import type { IWorldCollision } from "@/physics/collision/WorldCollision";
import { playerCollisionBox, type ICollisionBox } from "@/physics/collision/PlayerCollisionBody";
import { bodySupportHeight } from "@/physics/collision/body-contacts";
import { stepBodyPosition } from "@/physics/collision/step-body-position";
import { waterWalkingCollision } from "@/physics/water/water-walking";
import { hasStatusEffect } from "@/StatusEffects/status-effect-instances";
import { worldCollisionForGameState } from "../ground-sampler";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { sanitizeAimYaw } from "./player-projectile-origin";
import type { ISpellCaster } from "./spell-effects";
import { strikeMobWithSpell } from "./spell-mob-hit";

type TVector3 = [number, number, number];

/** How far each sub-step of a blink carries the caster. */
export const BLINK_STEP_LENGTH = 0.2 as const satisfies number;

/** Slack on deciding the caster stands on the ground mid-blink. */
const ON_GROUND_EPSILON = 1e-3;

/**
 * Where a body starting at `start` ends up carried `distance` along the
 * level heading `yaw` through the world, and how far it got.
 */
export function traceBlink(
  world: IWorldCollision,
  box: ICollisionBox,
  start: readonly [number, number, number],
  yaw: number,
  distance: number,
): { position: TVector3; travelled: number } {
  const dir_x: number = Math.sin(yaw);
  const dir_z: number = Math.cos(yaw);
  const steps: number = Math.max(1, Math.ceil(distance / BLINK_STEP_LENGTH));
  const step: number = distance / steps;
  let position: TVector3 = [start[0], start[1], start[2]];
  let travelled = 0;
  for (let i = 0; i < steps; i++) {
    const support: number = bodySupportHeight(world, position[0], position[2], position[1], box.radius);
    const [next] = stepBodyPosition(
      world,
      box,
      position,
      [dir_x * step, 0, dir_z * step],
      1,
      { on_ground: position[1] <= support + ON_GROUND_EPSILON, jumped: false },
    );
    const moved: number = Math.hypot(next[0] - position[0], next[2] - position[2]);
    position = next;
    travelled += moved;
    // Run into a wall: stop where it stopped them
    if (moved < step * 0.5) {
      break;
    }
  }
  return { position, travelled };
}

/** The mobs whose hitbox comes within `radius` of the segment `from` → `to`, nearest the start first. */
export function listMobsAlongPath(
  state: ILorahworldServerGameState,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  radius: number,
): string[] {
  const along: { mob_id: string; t: number }[] = [];
  for (const mob of Object.values(state.mobs)) {
    const definition = getMobTypeDefinition(mob.mob_type_id);
    const centre: TVector3 = [
      mob.position[0],
      mob.position[1] + definition.hitbox_center_height,
      mob.position[2],
    ];
    const { distance, t } = distancePointToSegment(centre, from, to);
    if (distance <= radius + definition.hit_radius) {
      along.push({ mob_id: mob.mob_id, t });
    }
  }
  return along.sort((a, b) => a.t - b.t).map(({ mob_id }) => mob_id);
}

/** Strike every mob along the streak; returns those struck. */
function strikeAlongPath(
  opts: ICombatSimulationOpts,
  caster: ISpellCaster,
  spell: SpellDefinition,
  strike: SpellPathStrike,
  from: TVector3,
  to: TVector3,
): string[] {
  const damage: number =
    scaleSpellDamage(strike.damage, caster.stats, spell.governing_stat) *
    caster.modifiers.damage_multiplier;
  const struck: string[] = listMobsAlongPath(opts.state, from, to, strike.radius);
  for (const mob_id of struck) {
    strikeMobWithSpell(opts, mob_id, {
      caster_uid: caster.uid,
      skill_tree_id: spell.skill_tree_id,
      damage,
      ...(strike.effects ? { effects: strike.effects } : {}),
      duration_multiplier: caster.modifiers.duration_multiplier,
    });
  }
  return struck;
}

/**
 * Carry the caster along their aim — striking what they pass, for a blink
 * with a strike — and show it as a path from where they stood.
 */
export function resolveBlink(
  opts: ICombatSimulationOpts,
  caster: ISpellCaster,
  aim: { yaw: number },
  spell: SpellDefinition,
  blink: SpellBlinkConfig,
): void {
  const { state, config } = opts;
  const movement = state.player_positions[caster.uid];
  if (!movement) {
    return;
  }
  const collision: IWorldCollision = worldCollisionForGameState(state, config.chunk_size);
  // A water walker blinks across water as they would walk it
  const world: IWorldCollision = hasStatusEffect(
    state.player_states[caster.uid]?.status_effects,
    "water_walking",
  )
    ? waterWalkingCollision(collision)
    : collision;
  const box: ICollisionBox = playerCollisionBox(
    getPlayerCollisionBody(state.player_appearances[caster.uid]),
    movement.crouching ?? false,
  );
  const from: TVector3 = [movement.position[0], movement.position[1], movement.position[2]];
  const { position } = traceBlink(world, box, from, sanitizeAimYaw(aim.yaw), blink.distance);
  movement.position = position;
  movement.velocity = [0, 0, 0];
  const chest: number = getSpellCastHeight(state.player_appearances[caster.uid]);
  const source: TCombatEntityRef = { kind: "player", uid: caster.uid };
  const path: [TVector3, TVector3] = [
    [from[0], from[1] + chest, from[2]],
    [position[0], position[1] + chest, position[2]],
  ];
  const struck: string[] = blink.strike
    ? strikeAlongPath(opts, caster, spell, blink.strike, path[0], path[1])
    : [];
  opts.log({
    kind: "spellEffect",
    spell_id: spell.spell_id,
    caster: source,
    position: [position[0], position[1], position[2]],
    radius: blink.strike?.radius ?? 0,
    targets: [source, ...struck.map((mob_id): TCombatEntityRef => ({ kind: "mob", mob_id }))],
    path,
  });
}
