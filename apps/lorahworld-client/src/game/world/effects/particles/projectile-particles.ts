// projectile-particles.ts
//
// What every projectile sheds as it flies and when it is loosed: a fireball
// trails embers and soot, a waterball a fine spray, a wind gust wisps, a
// boulder dust and grit, the healing orb motes of green light, Zoltraak
// violet-white sparks, an ice shard glittering frost, a falling star a long
// tail of starlight — and each throws a little flourish of the same where it
// leaves the caster's hand. A `Record` over every projectile type, so a new
// one is a type error until it has a trail (an arrow's is none at all).

import type { ProjectileTypeId } from "@lorahworld/common/Combat";
import type { IParticleBurst, TParticleMotion } from "./particle-bursts";
import type { ParticleRecipeId } from "./particle-recipes";

/** A stream of particles shed along a projectile's flight. */
export interface IParticleTrail {
  readonly recipe: ParticleRecipeId;
  /** Particles a second (times the projectile's drawn size). */
  readonly per_second: number;
  /** Born anywhere within this far of the projectile. */
  readonly radius: number;
  /** `along` drifts back the way it came. */
  readonly motion: TParticleMotion;
  readonly speed: readonly [number, number];
}

export interface IProjectileParticles {
  /** The colours a `main` / `accent` particle takes (sRGB hex). */
  readonly palette: readonly [main: string, accent: string];
  readonly trail: readonly IParticleTrail[];
  /** Thrown where it is loosed. */
  readonly cast: readonly IParticleBurst[];
}

export const PROJECTILE_PARTICLES: Record<ProjectileTypeId, IProjectileParticles> = {
  fireball: {
    palette: ["#ff7a1a", "#ffd23f"],
    trail: [
      { recipe: "ember", per_second: 42, radius: 0.18, motion: "along", speed: [0.4, 1.4] },
      { recipe: "smoke", per_second: 9, radius: 0.12, motion: "rise", speed: [0.2, 0.6] },
    ],
    cast: [
      { recipe: "spark", count: 10, shape: "point", motion: "burst", speed: [2, 4] },
      { recipe: "flame", count: 4, shape: "sphere", radius: 0.15, motion: "rise", speed: [0.3, 0.8] },
    ],
  },
  waterball: {
    palette: ["#1ac8ff", "#c9f6ff"],
    trail: [
      { recipe: "spray", per_second: 34, radius: 0.2, motion: "along", speed: [0.5, 1.6] },
      { recipe: "droplet", per_second: 7, radius: 0.15, motion: "still", speed: [0, 0.4] },
    ],
    cast: [{ recipe: "spray", count: 12, shape: "point", motion: "burst", speed: [1.5, 3.5] }],
  },
  wind_gust: {
    palette: ["#9ff0dc", "#f2fffb"],
    trail: [{ recipe: "wisp", per_second: 28, radius: 0.3, motion: "along", speed: [0.3, 1.2] }],
    cast: [{ recipe: "wisp", count: 8, shape: "point", motion: "burst", speed: [1.5, 3] }],
  },
  rock_blast: {
    palette: ["#9c7a4f", "#e0cfa5"],
    trail: [
      { recipe: "dust", per_second: 11, radius: 0.2, motion: "still", speed: [0, 0.3] },
      { recipe: "grit", per_second: 7, radius: 0.25, motion: "fall", speed: [0.2, 0.8] },
    ],
    cast: [
      { recipe: "dust", count: 5, shape: "point", motion: "burst", speed: [0.8, 1.6] },
      { recipe: "grit", count: 6, shape: "point", motion: "burst", speed: [2, 3.5] },
    ],
  },
  healing_orb: {
    palette: ["#5ee878", "#e0ffe6"],
    trail: [
      { recipe: "mote", per_second: 24, radius: 0.25, motion: "still", speed: [0, 0.4] },
      { recipe: "glitter", per_second: 10, radius: 0.3, motion: "still", speed: [0, 0.3] },
    ],
    cast: [{ recipe: "mote", count: 10, shape: "point", motion: "burst", speed: [1, 2] }],
  },
  // An arrow is loosed from a bow, not cast: it trails nothing
  arrow: { palette: ["#b89a6a", "#efe2c4"], trail: [], cast: [] },
  zoltraak: {
    palette: ["#b9a4ff", "#ffffff"],
    trail: [
      { recipe: "palette_spark", per_second: 32, radius: 0.1, motion: "along", speed: [0.5, 1.5] },
      { recipe: "glitter", per_second: 16, radius: 0.2, motion: "still", speed: [0, 0.3] },
    ],
    cast: [{ recipe: "palette_spark", count: 14, shape: "point", motion: "burst", speed: [2, 4.5] }],
  },
  sorganeil: {
    palette: ["#a46bff", "#f3e6ff"],
    trail: [
      { recipe: "mote", per_second: 20, radius: 0.35, motion: "swirl", speed: [0.3, 0.8] },
      { recipe: "shadow", per_second: 6, radius: 0.2, motion: "still", speed: [0, 0.3] },
    ],
    cast: [{ recipe: "mote", count: 10, shape: "point", motion: "burst", speed: [1, 2.5] }],
  },
  light_arrow: {
    palette: ["#ffe08a", "#fffbe8"],
    trail: [{ recipe: "glitter", per_second: 26, radius: 0.08, motion: "along", speed: [0.2, 0.8] }],
    cast: [{ recipe: "glitter", count: 5, shape: "point", motion: "burst", speed: [1, 2] }],
  },
  life_drain: {
    palette: ["#c8264f", "#ffc2d1"],
    trail: [
      { recipe: "palette_spark", per_second: 18, radius: 0.2, motion: "along", speed: [0.3, 1] },
      { recipe: "shadow", per_second: 5, radius: 0.15, motion: "still", speed: [0, 0.3] },
    ],
    cast: [{ recipe: "palette_spark", count: 8, shape: "point", motion: "burst", speed: [1.5, 3] }],
  },
  ice_shard: {
    palette: ["#8fdcff", "#eafaff"],
    trail: [
      { recipe: "frost", per_second: 28, radius: 0.15, motion: "along", speed: [0.2, 0.9] },
      { recipe: "steam", per_second: 4, radius: 0.1, motion: "still", speed: [0, 0.3] },
    ],
    cast: [{ recipe: "frost", count: 10, shape: "point", motion: "burst", speed: [1.5, 3] }],
  },
  boon_orb: {
    palette: ["#ffd166", "#fff6d0"],
    trail: [
      { recipe: "mote", per_second: 20, radius: 0.25, motion: "still", speed: [0, 0.4] },
      { recipe: "glitter", per_second: 10, radius: 0.3, motion: "still", speed: [0, 0.3] },
    ],
    cast: [{ recipe: "mote", count: 8, shape: "point", motion: "burst", speed: [1, 2] }],
  },
  // A falling star's long tail of starlight; it starts in the sky, so it
  // throws nothing where it begins
  falling_star: {
    palette: ["#c8b4ff", "#fffbe8"],
    trail: [
      { recipe: "star", per_second: 64, radius: 0.12, motion: "along", speed: [0.6, 2.2] },
      { recipe: "glitter", per_second: 22, radius: 0.3, motion: "still", speed: [0, 0.3] },
    ],
    cast: [],
  },
};

export function getProjectileParticles(projectile_type_id: ProjectileTypeId): IProjectileParticles {
  return PROJECTILE_PARTICLES[projectile_type_id];
}
