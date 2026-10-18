// water-waves.ts
//
// The swell on open water: a few long sine waves rolling in different
// directions, laid in world space so they run on across tile borders. The
// water shader displaces its surface by exactly this (its GLSL is written
// out from the same constants), and the splashes read it here to break on
// the surface where it is drawn. The swell dies down in the shallows —
// full only where the water is WAVE_FULL_DEPTH deep — so it never climbs
// the beach.

export interface IWaterWave {
  /** Unit direction the wave travels in, on the ground plane (x, z). */
  direction: readonly [number, number];
  /** Radians per world unit. */
  frequency: number;
  /** Radians per second. */
  speed: number;
  /** Height either way of the still surface, world units. */
  amplitude: number;
}

export const WATER_WAVES: readonly IWaterWave[] = [
  { direction: [0.6, 0.8], frequency: 0.9, speed: 1.3, amplitude: 0.045 },
  { direction: [-0.8, 0.6], frequency: 1.7, speed: 1.9, amplitude: 0.025 },
  { direction: [0.28, -0.96], frequency: 3.1, speed: 2.7, amplitude: 0.012 },
];

/** How deep the water must be for its swell to rise to full height. */
export const WAVE_FULL_DEPTH = 1.2 as const satisfies number;

/** How much of the swell water `depth` deep keeps (0 at the waterline). */
export function waveSwell(depth: number): number {
  return Math.min(Math.max(depth / WAVE_FULL_DEPTH, 0), 1);
}

/** The swell's height over the still surface at world (x, z), time `t` seconds. */
export function waterWaveHeight(x: number, z: number, t: number, depth: number): number {
  let height = 0;
  for (const wave of WATER_WAVES) {
    const phase = (x * wave.direction[0] + z * wave.direction[1]) * wave.frequency + t * wave.speed;
    height += Math.sin(phase) * wave.amplitude;
  }
  return height * waveSwell(depth);
}

function glslFloat(value: number): string {
  return Number.isInteger(value) ? `${value}.0` : `${value}`;
}

/**
 * GLSL for `waterWaveHeight` (without the swell) and its gradient, for the
 * shader: `float waveHeight(vec2 p, float t)` and `vec2 waveSlope(vec2 p,
 * float t)`.
 */
export function waterWavesGlsl(): string {
  const terms = WATER_WAVES.map((wave) => {
    const direction = `vec2(${glslFloat(wave.direction[0])}, ${glslFloat(wave.direction[1])})`;
    const phase = `dot(p, ${direction}) * ${glslFloat(wave.frequency)} + t * ${glslFloat(wave.speed)}`;
    return { wave, direction, phase };
  });
  return [
    "float waveHeight(vec2 p, float t) {",
    "  float h = 0.0;",
    ...terms.map(({ wave, phase }) => `  h += sin(${phase}) * ${glslFloat(wave.amplitude)};`),
    "  return h;",
    "}",
    "vec2 waveSlope(vec2 p, float t) {",
    "  vec2 s = vec2(0.0);",
    ...terms.map(
      ({ wave, direction, phase }) =>
        `  s += ${direction} * (cos(${phase}) * ${glslFloat(wave.amplitude * wave.frequency)});`,
    ),
    "  return s;",
    "}",
  ].join("\n");
}
