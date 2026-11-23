// impact-particles.ts
//
// What flies off where a projectile strikes and a combat effect plays,
// beside its flash (`combat-effect-styles.ts`): sparks and soot off a
// fireball, droplets off a waterball, wisps off a gust, chips and dust off
// a boulder, green motes off a healing orb, frost off an ice shard, a
// spray of starlight off a falling star — tinted by the flash's own colour
// (`main`) and core (`accent`). A `Record` over every effect kind, so a new
// one is a type error until it has its spray (or an empty list).

import type { CombatEffectKind } from "@/stores/useCombatEffectsStore";
import type { IParticleBurst } from "./particle-bursts";

export const IMPACT_PARTICLES: Record<CombatEffectKind, readonly IParticleBurst[]> = {
  fireball_impact: [
    { recipe: "spark", count: 26, shape: "point", motion: "burst", speed: [3, 7] },
    { recipe: "flame", count: 9, shape: "sphere", radius: 0.4, motion: "rise", speed: [0.5, 1.5] },
    { recipe: "ember", count: 10, shape: "sphere", radius: 0.5, motion: "rise", speed: [0.5, 1.5] },
    { recipe: "smoke", count: 7, shape: "sphere", radius: 0.35, motion: "rise", speed: [0.4, 1] },
  ],
  waterball_impact: [
    { recipe: "droplet", count: 26, shape: "point", motion: "burst", speed: [3, 6] },
    { recipe: "spray", count: 20, shape: "point", motion: "burst", speed: [2, 5] },
    { recipe: "steam", count: 4, shape: "sphere", radius: 0.3, motion: "rise", speed: [0.2, 0.6] },
  ],
  wind_gust_impact: [
    { recipe: "wisp", count: 16, shape: "point", motion: "outward", speed: [3, 6] },
    { recipe: "dust", count: 5, shape: "sphere", radius: 0.3, motion: "outward", speed: [1, 2] },
  ],
  rock_blast_impact: [
    { recipe: "grit", count: 24, shape: "point", motion: "burst", speed: [3, 7] },
    { recipe: "dust", count: 12, shape: "sphere", radius: 0.4, motion: "burst", speed: [0.5, 1.5] },
  ],
  healing_orb_impact: [
    { recipe: "mote", count: 18, shape: "point", motion: "burst", speed: [1, 2.5] },
    { recipe: "glitter", count: 10, shape: "sphere", radius: 0.5, motion: "rise", speed: [0.3, 1] },
    { recipe: "leaf", count: 4, shape: "point", motion: "burst", speed: [1, 2] },
  ],
  arrow_impact: [
    { recipe: "grit", count: 6, shape: "point", motion: "burst", speed: [1.5, 3] },
    { recipe: "dust", count: 3, shape: "point", motion: "burst", speed: [0.3, 0.8] },
  ],
  zoltraak_impact: [
    { recipe: "palette_spark", count: 22, shape: "point", motion: "burst", speed: [3, 7] },
    { recipe: "glitter", count: 10, shape: "sphere", radius: 0.4, motion: "burst", speed: [0.5, 1.5] },
  ],
  sorganeil_impact: [
    { recipe: "mote", count: 18, shape: "sphere", radius: 0.6, motion: "swirl", speed: [1, 2] },
    { recipe: "shadow", count: 6, shape: "sphere", radius: 0.4, motion: "rise", speed: [0.3, 0.8] },
  ],
  light_arrow_impact: [{ recipe: "glitter", count: 10, shape: "point", motion: "burst", speed: [2, 4] }],
  ice_shard_impact: [
    { recipe: "frost", count: 22, shape: "point", motion: "burst", speed: [2, 5] },
    { recipe: "steam", count: 4, shape: "sphere", radius: 0.3, motion: "rise", speed: [0.2, 0.6] },
  ],
  boon_orb_impact: [
    { recipe: "mote", count: 16, shape: "sphere", radius: 0.5, motion: "rise", speed: [0.6, 1.4] },
    { recipe: "glitter", count: 10, shape: "point", motion: "burst", speed: [1, 2.5] },
  ],
  life_drain_impact: [
    { recipe: "palette_spark", count: 16, shape: "point", motion: "burst", speed: [2, 4] },
    { recipe: "shadow", count: 5, shape: "sphere", radius: 0.3, motion: "rise", speed: [0.3, 0.8] },
  ],
  falling_star_impact: [
    { recipe: "star", count: 22, shape: "point", motion: "burst", speed: [3, 6] },
    { recipe: "glitter", count: 14, shape: "sphere", radius: 0.5, motion: "rise", speed: [0.5, 1.5] },
    { recipe: "dust", count: 5, shape: "disc", radius: 0.6, motion: "outward", speed: [1, 2] },
  ],
  heal_glow: [
    { recipe: "mote", count: 14, shape: "sphere", radius: 0.5, motion: "rise", speed: [0.6, 1.4] },
    { recipe: "glitter", count: 6, shape: "sphere", radius: 0.6, motion: "rise", speed: [0.3, 0.8] },
  ],
  mob_death: [
    { recipe: "steam", count: 9, shape: "sphere", radius: 0.5, motion: "burst", speed: [0.5, 1.5] },
    { recipe: "glitter", count: 8, shape: "sphere", radius: 0.6, motion: "rise", speed: [0.5, 1.2] },
  ],
};

export function getImpactParticles(kind: CombatEffectKind): readonly IParticleBurst[] {
  return IMPACT_PARTICLES[kind];
}
