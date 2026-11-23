// particle-recipes.ts
//
// Every kind of particle the spells shed, as data: how it is drawn — added
// onto the scene as a glow (sparks, embers, motes, droplets catching the
// light) or blended over it as a puff (smoke, dust, sand, petals) —, its
// colour from birth to death, how long it lives, how big it is at either
// end, how bright, and how it moves (gravity pulling it down or floating it
// up, drag slowing it). A colour is an sRGB hex, or the effect's own colour
// (`main`) or highlight (`accent`) — so one recipe of motes serves every
// school, tinted by whichever spell sheds it.

export const particleRecipeIds = [
  "spark",
  "ember",
  "flame",
  "smoke",
  "steam",
  "droplet",
  "spray",
  "wisp",
  "dust",
  "grit",
  "sand",
  "mote",
  "glitter",
  "palette_spark",
  "frost",
  "petal",
  "leaf",
  "shadow",
  "star",
] as const satisfies readonly string[];

export type ParticleRecipeId = (typeof particleRecipeIds)[number];

/** Added onto the scene (it shines), or blended over it (smoke, dust, petals). */
export type ParticleLayer = "glow" | "smoke";

/** An sRGB hex, or the effect's own colour or highlight. */
export type TParticleColor = `#${string}` | "main" | "accent";

export interface IParticleRecipe {
  readonly layer: ParticleLayer;
  /** Its colour at birth and at death. */
  readonly colors: readonly [TParticleColor, TParticleColor];
  /** Seconds it lives, at least and at most. */
  readonly life: readonly [number, number];
  /** Its size (world units across) at birth and at death. */
  readonly size: readonly [number, number];
  /** Its opacity at its brightest. */
  readonly alpha: number;
  /** Downward pull, units per second squared (negative floats it up). */
  readonly gravity: number;
  /** How quickly it slows, per second. */
  readonly drag: number;
}

export const PARTICLE_RECIPES: Record<ParticleRecipeId, IParticleRecipe> = {
  // Hot sparks flung out and falling, yellow cooling to orange
  spark: { layer: "glow", colors: ["#fff3b0", "#ff6a1a"], life: [0.35, 0.7], size: [0.16, 0.04], alpha: 1, gravity: 6, drag: 1.5 },
  // Embers drifting up, glowing out
  ember: { layer: "glow", colors: ["#ffd23f", "#ff4a0a"], life: [0.7, 1.4], size: [0.12, 0.04], alpha: 0.95, gravity: -1.2, drag: 1.2 },
  // A fat lick of flame, quick to rise and die
  flame: { layer: "glow", colors: ["#fff3b0", "#ff4a0a"], life: [0.28, 0.55], size: [0.42, 0.12], alpha: 0.85, gravity: -3.5, drag: 2 },
  // Soot rising and spreading
  smoke: { layer: "smoke", colors: ["#5a5048", "#2a2622"], life: [0.9, 1.6], size: [0.35, 1.1], alpha: 0.42, gravity: -0.8, drag: 1.6 },
  // Pale steam or mist
  steam: { layer: "smoke", colors: ["#f2f6fa", "#c8d4de"], life: [0.6, 1.2], size: [0.3, 0.9], alpha: 0.32, gravity: -0.6, drag: 2 },
  // Drops of water flung out and falling
  droplet: { layer: "glow", colors: ["#e6fbff", "#1ac8ff"], life: [0.4, 0.8], size: [0.13, 0.08], alpha: 0.95, gravity: 9, drag: 0.6 },
  // A fine spray, slowed quickly by the air
  spray: { layer: "glow", colors: ["#e8fbff", "#7fd6ff"], life: [0.3, 0.6], size: [0.08, 0.03], alpha: 0.8, gravity: 4, drag: 2.5 },
  // A wisp of moving air, swelling as it fades
  wisp: { layer: "glow", colors: ["accent", "main"], life: [0.4, 0.9], size: [0.16, 0.42], alpha: 0.32, gravity: 0, drag: 3 },
  // A cloud of dust, spreading
  dust: { layer: "smoke", colors: ["#b39a70", "#7a6448"], life: [0.7, 1.3], size: [0.3, 0.95], alpha: 0.5, gravity: -0.2, drag: 2.5 },
  // Chips of stone, thrown out and dropping hard
  grit: { layer: "smoke", colors: ["#8c7351", "#5a4630"], life: [0.5, 0.9], size: [0.11, 0.09], alpha: 1, gravity: 14, drag: 0.4 },
  // Grains of sand
  sand: { layer: "smoke", colors: ["#e3c98f", "#b8955a"], life: [0.6, 1.1], size: [0.09, 0.07], alpha: 1, gravity: 3, drag: 1.5 },
  // A mote of the spell's own light, floating up
  mote: { layer: "glow", colors: ["accent", "main"], life: [0.8, 1.6], size: [0.12, 0.04], alpha: 0.9, gravity: -0.6, drag: 1 },
  // A tiny bright sparkle, there and gone
  glitter: { layer: "glow", colors: ["#ffffff", "accent"], life: [0.25, 0.55], size: [0.1, 0.02], alpha: 1, gravity: 0.5, drag: 2 },
  // Sparks in the spell's own colours
  palette_spark: { layer: "glow", colors: ["accent", "main"], life: [0.3, 0.65], size: [0.13, 0.03], alpha: 1, gravity: 4, drag: 1.6 },
  // Frost glittering as it settles
  frost: { layer: "glow", colors: ["#ffffff", "#9fdcff"], life: [0.6, 1.2], size: [0.09, 0.03], alpha: 0.9, gravity: 1.2, drag: 2 },
  // Blossom petals drifting down
  petal: { layer: "smoke", colors: ["#ffe1ee", "#ff9cc9"], life: [1.2, 2.2], size: [0.13, 0.11], alpha: 0.95, gravity: 0.8, drag: 2.2 },
  // Torn leaves drifting down
  leaf: { layer: "smoke", colors: ["#9be37f", "#3f9e4a"], life: [1, 1.8], size: [0.13, 0.11], alpha: 0.95, gravity: 1, drag: 2 },
  // Dark violet shadow, curling up
  shadow: { layer: "smoke", colors: ["#3b1f5c", "#120a20"], life: [0.6, 1.2], size: [0.3, 0.75], alpha: 0.5, gravity: -0.3, drag: 2 },
  // A point of starlight, white fading to violet
  star: { layer: "glow", colors: ["#fffbe8", "#c8b4ff"], life: [0.4, 0.9], size: [0.15, 0.03], alpha: 1, gravity: 0, drag: 1 },
};

export function getParticleRecipe(recipe_id: ParticleRecipeId): IParticleRecipe {
  return PARTICLE_RECIPES[recipe_id];
}
