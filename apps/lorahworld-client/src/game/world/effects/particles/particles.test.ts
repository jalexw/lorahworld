import { describe, expect, test } from "bun:test";
import { projectileTypeIds, spellIds } from "@lorahworld/common/Combat";
import type { CombatEffectKind } from "@/stores/useCombatEffectsStore";
import type { ProjectilesStoreItem } from "@/stores/useProjectilesStore";
import { EFFECT_STYLES } from "@/game/world/effects/combat-effect-styles";
import {
  getSpellVisualStyle,
  spellVisualKinds,
} from "@/game/world/effects/spells/spell-effect-visuals";
import {
  createParticlePool,
  createParticleSample,
  emitParticle,
  particleEnvelope,
  sampleParticle,
  stepParticlePool,
  type IParticleSpawn,
} from "./particle-pool";
import { emitParticleBurst, particlePalette, type IParticleEmitContext, type TParticlePools } from "./particle-bursts";
import { startParticleBurst, stepParticleStreams, type IParticleStream } from "./particle-streams";
import { PARTICLE_RECIPES, particleRecipeIds } from "./particle-recipes";
import { PROJECTILE_PARTICLES } from "./projectile-particles";
import { IMPACT_PARTICLES } from "./impact-particles";
import { SPELL_PARTICLE_OVERRIDES, SPELL_VISUAL_PARTICLES, getSpellVisualParticles } from "./spell-visual-particles";
import { groundLine, spellParticleContext } from "./spell-particle-context";
import {
  CAST_FLOURISH_WINDOW_SECONDS,
  createSpellParticleSystem,
  emitImpactParticles,
  emitSpellVisualParticles,
  stepSpellParticleSystem,
  updateProjectileTrails,
} from "./spell-particle-system";

/** A fixed sequence of dice, so every run deals the same particles. */
function seeded(seed: number = 1): () => number {
  let state: number = seed;
  return (): number => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const SPAWN: IParticleSpawn = {
  x: 0, y: 10, z: 0, vx: 1, vy: 0, vz: 0, life: 1, size_start: 0.2, size_end: 0.1,
  r: 1, g: 0, b: 0, r_end: 0, g_end: 0, b_end: 1, alpha: 0.8, gravity: 10, drag: 0,
};

function pools(): TParticlePools {
  return { glow: createParticlePool(4000), smoke: createParticlePool(4000) };
}

function context(overrides: Partial<IParticleEmitContext> = {}): IParticleEmitContext {
  return {
    origin: [0, 0, 0],
    radius: 4,
    palette: particlePalette("#ff0000", "#00ff00"),
    scale: 1,
    random: seeded(),
    ...overrides,
  };
}

/** Every particle's place in a pool. */
function positions(pool: ReturnType<typeof createParticlePool>): [number, number, number][] {
  const sample = createParticleSample();
  return Array.from({ length: pool.count }, (_, i): [number, number, number] => {
    sampleParticle(pool, i, sample);
    return [sample.x, sample.y, sample.z];
  });
}

describe("the particle pool", () => {
  test("moves particles under gravity, fades and shifts their colour and size, and drops them when their life is over", () => {
    const pool = createParticlePool(8);
    emitParticle(pool, SPAWN);
    stepParticlePool(pool, 0.5);
    const sample = sampleParticle(pool, 0, createParticleSample());
    expect(sample.x).toBeCloseTo(0.5, 6);
    expect(sample.y).toBeLessThan(10);
    expect(sample.r).toBeCloseTo(0.5, 6);
    expect(sample.b).toBeCloseTo(0.5, 6);
    expect(sample.size).toBeCloseTo(0.15, 6);
    expect(sample.alpha).toBeLessThan(0.8);
    stepParticlePool(pool, 0.6);
    expect(pool.count).toBe(0);
  });

  test("drag slows a particle, and a full pool overwrites its oldest-written slots rather than growing", () => {
    const pool = createParticlePool(3);
    emitParticle(pool, { ...SPAWN, gravity: 0, drag: 2 });
    stepParticlePool(pool, 1);
    expect(sampleParticle(pool, 0, createParticleSample()).x).toBeLessThan(1);
    for (let i = 0; i < 5; i++) emitParticle(pool, SPAWN);
    expect(pool.count).toBe(3);
  });

  test("a particle swells in quickly and fades out over the rest of its life", () => {
    expect(particleEnvelope(0)).toBe(0);
    expect(particleEnvelope(0.08)).toBeCloseTo(1, 6);
    expect(particleEnvelope(0.5)).toBeGreaterThan(particleEnvelope(0.9));
    expect(particleEnvelope(1)).toBe(0);
  });
});

describe("bursts", () => {
  test("a disc's particles are born within its reach, a ring's at its edge, and rising ones rise", () => {
    const disc = pools();
    emitParticleBurst(disc, { recipe: "mote", count: 200, shape: "disc", radius_share: 1, motion: "rise", speed: [1, 2] }, context());
    expect(disc.glow.count).toBe(200);
    for (const [x, , z] of positions(disc.glow)) expect(Math.hypot(x, z)).toBeLessThanOrEqual(4 + 1e-6);
    stepParticlePool(disc.glow, 0.1);
    for (const [, y] of positions(disc.glow)) expect(y).toBeGreaterThan(0);

    const ring = pools();
    emitParticleBurst(ring, { recipe: "dust", count: 100, shape: "ring", radius: 3, motion: "outward", speed: [1, 1] }, context());
    expect(ring.smoke.count).toBe(100);
    for (const [x, , z] of positions(ring.smoke)) expect(Math.hypot(x, z)).toBeGreaterThan(2.7);
  });

  test("inward particles head for the centre; a cone's fill the cone along its heading", () => {
    const well = pools();
    emitParticleBurst(well, { recipe: "mote", count: 50, shape: "ring", radius: 3, motion: "inward", speed: [2, 2] }, context());
    const before = positions(well.glow).map(([x, , z]) => Math.hypot(x, z));
    stepParticlePool(well.glow, 0.2);
    positions(well.glow).forEach(([x, , z], i) => expect(Math.hypot(x, z)).toBeLessThan(before[i]!));

    const cone = pools();
    emitParticleBurst(
      cone,
      { recipe: "spark", count: 300, shape: "cone", radius_share: 1, motion: "along", speed: [1, 1] },
      context({ direction: [0, 0, 1], half_angle: 0.3, radius: 6 }),
    );
    for (const [x, y, z] of positions(cone.glow)) {
      expect(z).toBeGreaterThanOrEqual(0);
      expect(z).toBeLessThanOrEqual(6 + 1e-6);
      expect(Math.hypot(x, y)).toBeLessThanOrEqual(Math.tan(0.3) * z + 1e-6);
    }
  });

  test("a path's particles lie along the way it went; a palette's colours tint `main` / `accent` recipes", () => {
    const along = pools();
    emitParticleBurst(
      along,
      { recipe: "palette_spark", count: 60, shape: "path", motion: "still", speed: [0, 0] },
      context({ path: [[0, 1, 0], [10, 1, 0]] }),
    );
    for (const [x, y, z] of positions(along.glow)) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(10);
      expect(y).toBeCloseTo(1, 6);
      expect(z).toBeCloseTo(0, 6);
    }
    const sample = sampleParticle(along.glow, 0, createParticleSample());
    // palette_spark runs accent (green) → main (red)
    expect(sample.g).toBeGreaterThan(0.9);
  });

  test("a stream deals its particles over its span, all of them by the end", () => {
    const dealt = pools();
    const streams: IParticleStream[] = [];
    startParticleBurst(dealt, streams, { recipe: "mote", count: 100, shape: "point", motion: "still", speed: [0, 0], over_seconds: "effect" }, context(), 2);
    expect(dealt.glow.count).toBe(0);
    stepParticleStreams(dealt, streams, 1);
    expect(dealt.glow.count).toBe(50);
    stepParticleStreams(dealt, streams, 1.5);
    expect(dealt.glow.count).toBe(100);
    expect(streams).toHaveLength(0);
    // With no span it is dealt at once
    startParticleBurst(dealt, streams, { recipe: "mote", count: 10, shape: "point", motion: "still", speed: [0, 0] }, context(), 2);
    expect(dealt.glow.count).toBe(110);
  });
});

describe("the particle registries", () => {
  test("every recipe is sane", () => {
    for (const id of particleRecipeIds) {
      const recipe = PARTICLE_RECIPES[id];
      expect(recipe.life[0]).toBeGreaterThan(0);
      expect(recipe.life[1]).toBeGreaterThanOrEqual(recipe.life[0]);
      expect(recipe.alpha).toBeGreaterThan(0);
      expect(recipe.alpha).toBeLessThanOrEqual(1);
      expect(recipe.size[0]).toBeGreaterThan(0);
    }
  });

  test("every spell projectile trails something and every effect kind sprays something — an arrow nothing", () => {
    for (const id of projectileTypeIds) {
      expect(PROJECTILE_PARTICLES[id].trail.length > 0).toBe(id !== "arrow");
    }
    for (const kind of Object.keys(EFFECT_STYLES) as CombatEffectKind[]) {
      expect(IMPACT_PARTICLES[kind].length).toBeGreaterThan(0);
    }
    for (const kind of spellVisualKinds) {
      expect(SPELL_VISUAL_PARTICLES[kind].length).toBeGreaterThan(0);
    }
  });

  test("a spell's own particles play on its own visual, the kind's default on any other", () => {
    for (const spell_id of Object.keys(SPELL_PARTICLE_OVERRIDES) as (typeof spellIds)[number][]) {
      expect(spellIds).toContain(spell_id);
      const own = getSpellVisualStyle(spell_id).kind;
      expect(getSpellVisualParticles(spell_id, own, own)).toBe(SPELL_PARTICLE_OVERRIDES[spell_id]!);
    }
    expect(getSpellVisualParticles("battle_hymn", "sparkle", "aura_ring")).toBe(SPELL_VISUAL_PARTICLES.sparkle);
  });
});

describe("where a spell sheds its particles", () => {
  test("a breath's cone opens from the caster's chest along its axis, as wide as the spell", () => {
    const ctx = spellParticleContext(
      { spell_id: "dragons_breath", kind: "cone_blast", position: [0, 0, 0], radius: 6, path: [[0, 1.2, 0], [0, 1.2, 6]] },
      particlePalette("#ffffff", "#ffffff"),
      seeded(),
    );
    expect(ctx.origin).toEqual([0, 1.2, 0]);
    expect(ctx.direction).toEqual([0, 0, 1]);
    expect(ctx.half_angle).toBe(0.45);
  });

  test("a fissure runs flat along the ground from the caster's feet, however the aim was pitched", () => {
    const line = groundLine([1, 2, 1], [[1, 3.2, 1], [1, 1, 10]], 11);
    expect(line[0]).toEqual([1, 2, 1]);
    expect(line[1]![1]).toBe(2);
    expect(line[1]![2]).toBeCloseTo(12, 6);
  });
});

describe("the spell particle system", () => {
  const projectile = (overrides: Partial<ProjectilesStoreItem> = {}): ProjectilesStoreItem => ({
    projectile_id: "p1",
    projectile_type_id: "fireball",
    owner: { kind: "mob", mob_id: "m" },
    position: [0, 1, 0],
    velocity: [0, 0, 20],
    server_tick: 0,
    server_timestamp: 1000,
    ...overrides,
  });

  test("a projectile just loosed throws its flourish, then trails as it flies, and is forgotten once gone", () => {
    const system = createSpellParticleSystem({ glow: 4000, smoke: 1000 }, seeded());
    updateProjectileTrails(system, [projectile()], 1000 + 50, 0.016);
    const flourish: number = system.pools.glow.count;
    expect(flourish).toBeGreaterThan(0);
    for (let frame = 1; frame <= 30; frame++) {
      updateProjectileTrails(system, [projectile()], 1050 + frame * 16, 0.016);
    }
    // About 42 embers a second over half a second
    expect(system.pools.glow.count - flourish).toBeGreaterThan(15);
    expect(system.pools.smoke.count).toBeGreaterThan(0);
    updateProjectileTrails(system, [], 2000, 0.016);
    expect(system.trails.size).toBe(0);
  });

  test("a projectile already long in flight when first seen throws no flourish", () => {
    const system = createSpellParticleSystem({ glow: 4000, smoke: 1000 }, seeded());
    updateProjectileTrails(system, [projectile()], 1000 + (CAST_FLOURISH_WINDOW_SECONDS + 1) * 1000, 0.016);
    expect(system.pools.glow.count).toBe(0);
  });

  test("an impact sprays at once; a zone keeps shedding for as long as it lasts", () => {
    const system = createSpellParticleSystem({ glow: 4000, smoke: 1000 }, seeded());
    emitImpactParticles(system, "fireball_impact", [0, 1, 0]);
    expect(system.pools.glow.count).toBeGreaterThan(20);
    const style = getSpellVisualStyle("wildfire");
    emitSpellVisualParticles(system, { spell_id: "wildfire", kind: "ground_zone", position: [5, 0, 5], radius: 3.5 }, style, style.kind);
    expect(system.streams.length).toBeGreaterThan(0);
    for (let t = 0; t < 5; t += 0.05) stepSpellParticleSystem(system, 0.05);
    expect(system.streams.length).toBeGreaterThan(0);
    for (let t = 0; t < 1.5; t += 0.05) stepSpellParticleSystem(system, 0.05);
    expect(system.streams).toHaveLength(0);
  });
});
