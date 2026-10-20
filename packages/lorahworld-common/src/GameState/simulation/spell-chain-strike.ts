// spell-chain-strike.ts
//
// A bolt that leaps from mob to mob (chain lightning): it strikes the
// first mob along the caster's aim — forgiving of a near miss, never
// through a wall — then leaps to the nearest mob it has not struck within
// the spell's jump radius of the last, one it can see, each hit weaker by
// the falloff. Mobs only. A cast with no mob along the aim is refused
// before any mana is spent (`findChainStrikeFirstTarget`).

import { getMobTypeDefinition } from "@/Combat/MobType";
import type { ServerMobState } from "@/Combat/ServerMobState";
import type { SpellChainStrikeConfig, SpellDefinition } from "@/Combat/Spell";
import type { TCombatEntityRef } from "@/Combat/CombatEntityRef";
import { aimDirection, distancePointToSegment } from "@/Combat/combat-math";
import type { IWorldCollision } from "@/physics/collision/WorldCollision";
import { segmentSolidEntry } from "@/physics/collision/point-queries";
import { scaleSpellDamage } from "@/PlayerStats/stat-modifiers";
import { getMobHitExperience } from "@/SkillTrees/skill-experience";
import type { ILorahworldServerGameState } from "../game-state-schema";
import { worldCollisionForGameState } from "../ground-sampler";
import { damageMob } from "./apply-damage";
import { grantSkillExperience } from "./apply-skill-actions";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { hasLineOfSight } from "./mob-sight";
import { clampAimPitch, getPlayerProjectileOrigin, sanitizeAimYaw } from "./player-projectile-origin";
import type { ISpellCaster } from "./spell-effects";
import { grantMobStatusEffects } from "./status-effects";

type TVector3 = [number, number, number];

/** How near a miss the first strike still forgives (on top of the mob's own size). */
export const CHAIN_STRIKE_AIM_RADIUS = 1 as const satisfies number;

function mobCentre(mob: ServerMobState): TVector3 {
  const definition = getMobTypeDefinition(mob.mob_type_id);
  return [mob.position[0], mob.position[1] + definition.hitbox_center_height, mob.position[2]];
}

/** Where the bolt leaves the caster's hand, and its heading. */
function chainOrigin(
  state: ILorahworldServerGameState,
  uid: string,
  aim: { yaw: number; pitch: number },
): { origin: TVector3; direction: TVector3 } | null {
  const direction = aimDirection(sanitizeAimYaw(aim.yaw), clampAimPitch(aim.pitch));
  const origin = getPlayerProjectileOrigin(state, uid, direction);
  return origin ? { origin, direction } : null;
}

/** The mob a chain's first strike lands on, or null with none along the aim. */
export function findChainStrikeFirstTarget(
  state: ILorahworldServerGameState,
  world: IWorldCollision,
  uid: string,
  aim: { yaw: number; pitch: number },
  range: number,
): ServerMobState | null {
  const start = chainOrigin(state, uid, aim);
  if (!start) {
    return null;
  }
  const { origin, direction } = start;
  const end: TVector3 = [
    origin[0] + direction[0] * range,
    origin[1] + direction[1] * range,
    origin[2] + direction[2] * range,
  ];
  const solid = segmentSolidEntry(world, origin, end);
  const reach: number = solid ? solid.clear : 1;
  let best: ServerMobState | null = null;
  let bestT: number = Infinity;
  for (const mob of Object.values(state.mobs)) {
    const { distance, t } = distancePointToSegment(mobCentre(mob), origin, end);
    const slack: number = getMobTypeDefinition(mob.mob_type_id).hit_radius + CHAIN_STRIKE_AIM_RADIUS;
    if (distance <= slack && t <= reach && t < bestT) {
      best = mob;
      bestT = t;
    }
  }
  return best;
}

/** The mobs the bolt strikes, in order: the first, then each leap. */
export function planChainStrike(
  state: ILorahworldServerGameState,
  world: IWorldCollision,
  first: ServerMobState,
  chain: Pick<SpellChainStrikeConfig, "jumps" | "jump_radius">,
): ServerMobState[] {
  const struck: ServerMobState[] = [first];
  const taken = new Set<string>([first.mob_id]);
  for (let jump = 0; jump < chain.jumps; jump++) {
    const last: TVector3 = mobCentre(struck[struck.length - 1]!);
    let next: ServerMobState | null = null;
    let nextDistance: number = Infinity;
    for (const mob of Object.values(state.mobs)) {
      if (taken.has(mob.mob_id)) {
        continue;
      }
      const centre: TVector3 = mobCentre(mob);
      const distance: number = Math.hypot(centre[0] - last[0], centre[1] - last[1], centre[2] - last[2]);
      if (distance <= chain.jump_radius && distance < nextDistance && hasLineOfSight(world, last, centre)) {
        next = mob;
        nextDistance = distance;
      }
    }
    if (!next) {
      break;
    }
    struck.push(next);
    taken.add(next.mob_id);
  }
  return struck;
}

/** Strike the chain: each mob for its share, training the school, the path logged for clients. */
export function resolveChainStrike(
  opts: ICombatSimulationOpts,
  caster: ISpellCaster,
  aim: { yaw: number; pitch: number },
  spell: SpellDefinition,
  chain: SpellChainStrikeConfig,
): void {
  const { state, config } = opts;
  const world: IWorldCollision = worldCollisionForGameState(state, config.chunk_size);
  const first = findChainStrikeFirstTarget(state, world, caster.uid, aim, chain.range);
  const start = chainOrigin(state, caster.uid, aim);
  if (!first || !start) {
    return;
  }
  const struck: ServerMobState[] = planChainStrike(state, world, first, chain);
  const path: TVector3[] = [start.origin, ...struck.map(mobCentre)];
  const source: TCombatEntityRef = { kind: "player", uid: caster.uid };
  let damage: number =
    scaleSpellDamage(chain.damage, caster.stats, spell.governing_stat) *
    caster.modifiers.damage_multiplier;
  for (const mob of struck) {
    const result = damageMob(opts, mob.mob_id, damage, source);
    damage *= chain.falloff;
    if (!result) {
      continue;
    }
    grantSkillExperience(
      opts,
      caster.uid,
      spell.skill_tree_id,
      getMobHitExperience({
        damage_dealt: result.dealt,
        killed: result.killed,
        mob_max_health: result.max_health,
      }),
    );
    if (!result.killed && chain.effects) {
      grantMobStatusEffects(opts, mob.mob_id, chain.effects, {
        source,
        duration_multiplier: caster.modifiers.duration_multiplier,
        skill_tree_id: spell.skill_tree_id,
      });
    }
  }
  const last: TVector3 = path[path.length - 1]!;
  opts.log({
    kind: "spellEffect",
    spell_id: spell.spell_id,
    caster: source,
    position: last,
    radius: 0,
    targets: struck.map((mob): TCombatEntityRef => ({ kind: "mob", mob_id: mob.mob_id })),
    path,
  });
}
