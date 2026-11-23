// spell-sky-barrage.ts
//
// Projectiles called down out of the sky (Starfall, Hailstorm): the point
// is found as an area strike finds its own (where the aim first meets a
// mob, a wall or the ground), then each projectile is dropped onto its own
// spot scattered round it — from its own height, so they land one after
// another, slanting in a little from one side as a shower does. Under a
// roof they fall from the ceiling. Every projectile is an ordinary one from
// then on: it wounds the first entity it meets (never its caster) or
// bursts on the ground, and trains the school where it lands.

import type { ServerProjectileState } from "@/Combat/ServerProjectileState";
import type { SpellDefinition, SpellSkyBarrageConfig } from "@/Combat/Spell";
import type { TCombatEntityRef } from "@/Combat/CombatEntityRef";
import { SKY_BARRAGE_SLANT, secondsToTicks } from "@/Combat/combat-constants";
import type { IWorldCollision } from "@/physics/collision/WorldCollision";
import { segmentSolidEntry } from "@/physics/collision/point-queries";
import { worldCollisionForGameState } from "../ground-sampler";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { findSpellTargetPoint } from "./spell-area-strike";
import { scaleSpellImpact, type ISpellCaster } from "./spell-effects";

type TVector3 = [number, number, number];

export { SKY_BARRAGE_SLANT };
/** Extra flight time past reaching the ground, so a projectile never fizzles in the air. */
const SKY_BARRAGE_LIFETIME_SLACK_SECONDS = 0.75;
/** How far above the ground a projectile is aimed to land (its burst point). */
const LANDING_LIFT = 0.1;

/** One projectile of a barrage: where it starts, its unit heading and how far it falls. */
export interface ISkyBarrageDrop {
  readonly start: TVector3;
  readonly direction: TVector3;
  readonly distance: number;
}

/**
 * Plan a barrage onto `point` (pure, given `random`): `count` drops, each
 * landing on its own spot evenly scattered by area within the radius,
 * falling from `height` plus up to `stagger_height` more along the one
 * slanting heading the whole shower shares.
 */
export function planSkyBarrage(
  point: readonly [number, number, number],
  barrage: Pick<SpellSkyBarrageConfig, "count" | "radius" | "height" | "stagger_height">,
  random: () => number,
): ISkyBarrageDrop[] {
  const slant_yaw: number = random() * Math.PI * 2;
  const direction: TVector3 = [
    Math.sin(slant_yaw) * Math.sin(SKY_BARRAGE_SLANT),
    -Math.cos(SKY_BARRAGE_SLANT),
    Math.cos(slant_yaw) * Math.sin(SKY_BARRAGE_SLANT),
  ];
  const drops: ISkyBarrageDrop[] = [];
  for (let i = 0; i < Math.max(0, Math.floor(barrage.count)); i++) {
    const angle: number = random() * Math.PI * 2;
    const spread: number = Math.sqrt(random()) * barrage.radius;
    const height: number = barrage.height + random() * barrage.stagger_height;
    // The fall from that height along the slanting heading
    const distance: number = height / -direction[1];
    const land: TVector3 = [
      point[0] + Math.cos(angle) * spread,
      point[1] + LANDING_LIFT,
      point[2] + Math.sin(angle) * spread,
    ];
    drops.push({
      start: [
        land[0] - direction[0] * distance,
        land[1] - direction[1] * distance,
        land[2] - direction[2] * distance,
      ],
      direction,
      distance,
    });
  }
  return drops;
}

/**
 * A drop lowered beneath anything solid above its landing spot (a roof, a
 * cave's ceiling), so it falls from the open air below it.
 */
export function clearSkyBarrageDrop(world: IWorldCollision, drop: ISkyBarrageDrop): ISkyBarrageDrop {
  const land: TVector3 = [
    drop.start[0] + drop.direction[0] * drop.distance,
    drop.start[1] + drop.direction[1] * drop.distance,
    drop.start[2] + drop.direction[2] * drop.distance,
  ];
  const blocked = segmentSolidEntry(world, land, drop.start);
  if (!blocked) {
    return drop;
  }
  const distance: number = drop.distance * blocked.clear * 0.95;
  return {
    start: [
      land[0] - drop.direction[0] * distance,
      land[1] - drop.direction[1] * distance,
      land[2] - drop.direction[2] * distance,
    ],
    direction: drop.direction,
    distance,
  };
}

/** Call the barrage down: spawn every projectile, logged for clients, and the spectacle at the point. */
export function resolveSkyBarrage(
  opts: ICombatSimulationOpts,
  caster: ISpellCaster,
  aim: { yaw: number; pitch: number },
  spell: SpellDefinition,
  barrage: SpellSkyBarrageConfig,
): void {
  const { state, config } = opts;
  const point = findSpellTargetPoint(opts, caster.uid, aim, "aim", barrage.range);
  if (!point) {
    return;
  }
  const world: IWorldCollision = worldCollisionForGameState(state, config.chunk_size);
  const impact = scaleSpellImpact(barrage.impact, spell, caster);
  const scale: number = barrage.scale ?? 1;
  const source: TCombatEntityRef = { kind: "player", uid: caster.uid };
  for (const planned of planSkyBarrage(point, barrage, opts.random ?? Math.random)) {
    const drop: ISkyBarrageDrop = clearSkyBarrageDrop(world, planned);
    const projectile: ServerProjectileState = {
      projectile_id: crypto.randomUUID(),
      projectile_type_id: barrage.projectile_type_id,
      owner: source,
      position: [...drop.start],
      velocity: [
        drop.direction[0] * barrage.speed,
        drop.direction[1] * barrage.speed,
        drop.direction[2] * barrage.speed,
      ],
      impact: { ...impact },
      hit_radius: barrage.hit_radius,
      ...(scale !== 1 ? { scale } : {}),
      skill_tree_id: spell.skill_tree_id,
      spawned_at_tick: state.server_tick,
      expires_at_tick:
        state.server_tick +
        secondsToTicks(drop.distance / barrage.speed + SKY_BARRAGE_LIFETIME_SLACK_SECONDS, config.tickrate),
    };
    state.projectiles[projectile.projectile_id] = projectile;
    opts.log({ kind: "projectileSpawned", projectile: { ...projectile } });
  }
  opts.log({
    kind: "spellEffect",
    spell_id: spell.spell_id,
    caster: source,
    position: [...point],
    radius: barrage.radius,
    targets: [],
  });
}

export default resolveSkyBarrage;
