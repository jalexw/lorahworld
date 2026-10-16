import { getAtmosphereTypeDefinition } from "@lorahworld/common/Atmosphere";
import { hashStringToSeed } from "@lorahworld/common/Terrain/ChunkTerrainGenerator/noise";
import { createSeededRandom } from "@lorahworld/common/Terrain/ChunkTerrainGenerator/seeded-random";
import { buildHorizonRidgePath } from "./horizon-ridge";
import {
  generateStarField,
  starFieldBackground,
  type BackdropStar,
  type StarFieldBackground,
} from "./star-field";

// The layers of the title screen's sky, top to bottom of the stack: the
// overworld's own night sky, glows that breathe in and out, stars that
// twinkle, and two lines of hills drawn from the terrain noise. All of it is
// static data computed once; the motion is CSS opacity loops.

/** The night sky the overworld fades to after dusk — the game's own colour. */
export const OVERWORLD_NIGHT_SKY: string =
  getAtmosphereTypeDefinition("overworld").look.sky_night;

export const SKY_GRADIENT: string =
  `linear-gradient(to bottom, ${OVERWORLD_NIGHT_SKY} 0%, #0a0f2a 45%, ` +
  "#1a1636 72%, #2b1b30 100%)";

/** A layer's CSS background: its image list, and for stars each tile's size and spot. */
export type SkyLayerBackground = Pick<StarFieldBackground, "backgroundImage"> &
  Partial<StarFieldBackground>;

/** A layer whose opacity loops (`animate-sky-glow` / `animate-twinkle`). */
export interface AnimatedSkyLayer {
  id: string;
  background: SkyLayerBackground;
  durationSeconds: number;
  /** Negative, so each layer starts mid-cycle instead of all in step. */
  delaySeconds: number;
}

/**
 * Light washes that swell and fade out of phase with each other: the last
 * of the sunset behind the hills, and two faint arcane auroras overhead.
 */
export const SKY_GLOW_LAYERS: readonly AnimatedSkyLayer[] = [
  {
    id: "sunset",
    background: {
      backgroundImage:
        "radial-gradient(ellipse 75% 45% at 50% 100%, rgba(214, 140, 74, 0.55) 0%, " +
        "rgba(155, 42, 47, 0.25) 45%, rgba(155, 42, 47, 0) 75%)",
    },
    durationSeconds: 16,
    delaySeconds: 0,
  },
  {
    id: "violet-aurora",
    background: {
      backgroundImage:
        "radial-gradient(ellipse 55% 40% at 18% 22%, rgba(110, 86, 200, 0.35) 0%, " +
        "rgba(110, 86, 200, 0) 70%)",
    },
    durationSeconds: 16,
    delaySeconds: -8,
  },
  {
    id: "teal-aurora",
    background: {
      backgroundImage:
        "radial-gradient(ellipse 50% 35% at 82% 28%, rgba(56, 160, 170, 0.22) 0%, " +
        "rgba(56, 160, 170, 0) 70%)",
    },
    durationSeconds: 22,
    delaySeconds: -5,
  },
];

/** Stars stay above this line (percent of the height), clear of the hills. */
const STAR_HORIZON = 72;

const STAR_LAYER_SPECS = [
  { count: 70, durationSeconds: 4, delaySeconds: 0 },
  { count: 55, durationSeconds: 6.5, delaySeconds: -2 },
  { count: 40, durationSeconds: 9, delaySeconds: -5 },
] as const;

/**
 * The stars of each twinkling layer, for the sky drawn as a still picture
 * (the social card and the app icons, `components/brand-images/`).
 */
export const STAR_FIELDS: readonly (readonly BackdropStar[])[] =
  STAR_LAYER_SPECS.map(({ count }, layer: number) =>
    generateStarField({
      count,
      horizon: STAR_HORIZON,
      random: createSeededRandom(hashStringToSeed(`lorahworld-sky-stars-${layer}`)),
    }),
  );

/** Three layers of stars twinkling at different rates, so the sky shimmers. */
export const STAR_LAYERS: readonly AnimatedSkyLayer[] = STAR_LAYER_SPECS.map(
  ({ durationSeconds, delaySeconds }, layer: number) => ({
    id: `stars-${layer}`,
    background: starFieldBackground(STAR_FIELDS[layer] ?? []),
    durationSeconds,
    delaySeconds,
  }),
);

export interface HorizonRidgeLayer {
  id: string;
  path: string;
  fill: string;
}

/** A far range of hazy indigo hills and a near, almost black one. */
export const HORIZON_RIDGES: readonly HorizonRidgeLayer[] = [
  {
    id: "far-hills",
    path: buildHorizonRidgePath({
      seed: hashStringToSeed("lorahworld-far-hills"),
      baseline: 210,
      amplitude: 150,
      octaves: [
        { period: 260, amplitude: 1 },
        { period: 90, amplitude: 0.35 },
        { period: 30, amplitude: 0.1 },
      ],
      samples: 96,
    }),
    fill: "#16132a",
  },
  {
    id: "near-hills",
    path: buildHorizonRidgePath({
      seed: hashStringToSeed("lorahworld-near-hills"),
      baseline: 285,
      amplitude: 120,
      octaves: [
        { period: 340, amplitude: 1 },
        { period: 110, amplitude: 0.3 },
        { period: 18, amplitude: 0.06 },
      ],
      samples: 128,
    }),
    fill: "#07080f",
  },
];
