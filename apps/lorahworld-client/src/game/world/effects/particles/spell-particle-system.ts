// spell-particle-system.ts
//
// The spells' particles as one system: two pools (glows added onto the
// scene, puffs blended over it), the streams still flowing, and what each
// projectile in flight last shed. It is told what happens — an impact
// played, a spell visual begun — and asked each frame to shed the trails of
// the projectiles in flight (a flourish for one just loosed) and to move
// everything on. Pure: no stores, no three.js; the component feeds it.

import type { ProjectileTypeId } from "@lorahworld/common/Combat";
import type { CombatEffectKind } from "@/stores/useCombatEffectsStore";
import type { ProjectilesStoreItem } from "@/stores/useProjectilesStore";
import type { SpellVisualEffect } from "@/stores/useSpellEffectsStore";
import { getCombatEffectStyle } from "@/game/world/effects/combat-effect-styles";
import type { ISpellVisualStyle, SpellVisualKind } from "@/game/world/effects/spells/spell-effect-visuals";
import {
  getProjectileFlightPosition,
  getProjectileFlightVelocity,
} from "@/game/world/projectiles/projectile-flight-transform";
import {
  emitParticleBurst,
  particlePalette,
  type IParticleBurst,
  type IParticleEmitContext,
  type IParticlePalette,
  type TParticlePools,
} from "./particle-bursts";
import { createParticlePool, stepParticlePool } from "./particle-pool";
import { startParticleBurst, stepParticleStreams, type IParticleStream } from "./particle-streams";
import { getImpactParticles } from "./impact-particles";
import { getProjectileParticles } from "./projectile-particles";
import { spellParticleContext } from "./spell-particle-context";
import { getSpellVisualParticles } from "./spell-visual-particles";

type TVector3 = [number, number, number];

/** A projectile counts as just loosed (and throws its flourish) this soon into its flight. */
export const CAST_FLOURISH_WINDOW_SECONDS = 0.3;
/** The longest frame stepped at once (a tab coming back from the background). */
export const MAX_PARTICLE_STEP_SECONDS = 0.1;

interface ITrailState {
  last: TVector3;
  /** Fractions of a particle owed to each trail, carried to the next frame. */
  carry: number[];
}

export interface ISpellParticleSystem {
  readonly pools: TParticlePools;
  readonly streams: IParticleStream[];
  readonly trails: Map<string, ITrailState>;
  readonly random: () => number;
}

export function createSpellParticleSystem(
  capacity: { glow: number; smoke: number },
  random: () => number = Math.random,
): ISpellParticleSystem {
  return {
    pools: { glow: createParticlePool(capacity.glow), smoke: createParticlePool(capacity.smoke) },
    streams: [],
    trails: new Map(),
    random,
  };
}

const impactPalettes = new Map<CombatEffectKind, IParticlePalette>();
const projectilePalettes = new Map<ProjectileTypeId, IParticlePalette>();

function impactPalette(kind: CombatEffectKind): IParticlePalette {
  let palette = impactPalettes.get(kind);
  if (!palette) {
    const style = getCombatEffectStyle(kind);
    palette = particlePalette(style.color, style.coreColor);
    impactPalettes.set(kind, palette);
  }
  return palette;
}

function projectilePalette(projectile_type_id: ProjectileTypeId): IParticlePalette {
  let palette = projectilePalettes.get(projectile_type_id);
  if (!palette) {
    const [main, accent] = getProjectileParticles(projectile_type_id).palette;
    palette = particlePalette(main, accent);
    projectilePalettes.set(projectile_type_id, palette);
  }
  return palette;
}

/** Spray the particles of an impact (or a heal glow, a death) at `position`. */
export function emitImpactParticles(
  system: ISpellParticleSystem,
  kind: CombatEffectKind,
  position: readonly [number, number, number],
): void {
  const context: IParticleEmitContext = {
    origin: position,
    radius: 1,
    palette: impactPalette(kind),
    scale: 1,
    random: system.random,
  };
  for (const burst of getImpactParticles(kind)) {
    emitParticleBurst(system.pools, burst, context);
  }
}

/**
 * Start the particles of a spell visual just begun, in its look (`style`):
 * its spell's own flavour when the visual is the spell's own kind
 * (`own_kind`), else the kind's default (an aura's sparkle on an ally).
 */
export function emitSpellVisualParticles(
  system: ISpellParticleSystem,
  effect: Pick<SpellVisualEffect, "spell_id" | "kind" | "position" | "radius" | "path">,
  style: ISpellVisualStyle,
  own_kind: SpellVisualKind,
): void {
  const context = spellParticleContext(effect, particlePalette(style.color, style.accent_color), system.random);
  for (const burst of getSpellVisualParticles(effect.spell_id, effect.kind, own_kind)) {
    startParticleBurst(system.pools, system.streams, burst, context, style.duration_ms / 1000);
  }
}

/**
 * Shed the trails of every projectile in flight for the `dt` seconds since
 * the last frame (along the way it came, so a fast one leaves an even
 * trail), throw the flourish of any just loosed, and forget the ones gone.
 */
export function updateProjectileTrails(
  system: ISpellParticleSystem,
  projectiles: readonly ProjectilesStoreItem[],
  now_ms: number,
  dt: number,
): void {
  const seen = new Set<string>();
  for (const projectile of projectiles) {
    seen.add(projectile.projectile_id);
    const particles = getProjectileParticles(projectile.projectile_type_id);
    const position: TVector3 = getProjectileFlightPosition(projectile, now_ms);
    const state: ITrailState | undefined = system.trails.get(projectile.projectile_id);
    const palette: IParticlePalette = projectilePalette(projectile.projectile_type_id);
    const scale: number = projectile.scale ?? 1;
    if (!state) {
      const flown: number = (now_ms - projectile.server_timestamp) / 1000;
      if (flown < CAST_FLOURISH_WINDOW_SECONDS) {
        emitBursts(system, particles.cast, { origin: projectile.position, radius: 1, palette, scale, random: system.random });
      }
      system.trails.set(projectile.projectile_id, { last: position, carry: particles.trail.map(() => 0) });
      continue;
    }
    const velocity = getProjectileFlightVelocity(projectile, now_ms);
    const speed: number = Math.hypot(velocity[0], velocity[1], velocity[2]);
    const back: TVector3 =
      speed > 1e-6 ? [-velocity[0] / speed, -velocity[1] / speed, -velocity[2] / speed] : [0, 1, 0];
    particles.trail.forEach((trail, index) => {
      const owed: number = (state.carry[index] ?? 0) + trail.per_second * scale * dt;
      const count: number = Math.floor(owed);
      state.carry[index] = owed - count;
      if (count <= 0) return;
      const burst: IParticleBurst = {
        recipe: trail.recipe,
        count,
        shape: "path",
        radius: trail.radius * Math.max(0.5, scale),
        motion: trail.motion,
        speed: trail.speed,
      };
      emitParticleBurst(system.pools, burst, {
        origin: position,
        radius: 0,
        path: [state.last, position],
        direction: back,
        palette,
        scale,
        random: system.random,
      });
    });
    state.last = position;
  }
  for (const projectile_id of system.trails.keys()) {
    if (!seen.has(projectile_id)) system.trails.delete(projectile_id);
  }
}

function emitBursts(system: ISpellParticleSystem, bursts: readonly IParticleBurst[], context: IParticleEmitContext): void {
  for (const burst of bursts) {
    emitParticleBurst(system.pools, burst, context);
  }
}

/** Move every stream and particle on by `dt` seconds (capped, after a long pause). */
export function stepSpellParticleSystem(system: ISpellParticleSystem, dt: number): void {
  const step: number = Math.min(MAX_PARTICLE_STEP_SECONDS, Math.max(0, dt));
  stepParticleStreams(system.pools, system.streams, step);
  stepParticlePool(system.pools.glow, step);
  stepParticlePool(system.pools.smoke, step);
}

/** Drop everything (leaving a world). */
export function clearSpellParticleSystem(system: ISpellParticleSystem): void {
  system.pools.glow.count = 0;
  system.pools.smoke.count = 0;
  system.streams.length = 0;
  system.trails.clear();
}
