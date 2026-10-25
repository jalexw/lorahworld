// sky-dome-material.ts
//
// The sky dome's shader: a sphere round the camera painted from the horizon
// color up to the zenith color (the horizon's pale band hugging the skyline,
// the deep color overhead), with the dusk glow pooling low round the sun's
// bearing as it rises and sets and a little of it all along the horizon.
// Below the horizon it stays the horizon color — the fog's color — so the
// land fading into the fog melts into the sky. Haze (fog, rain, water)
// washes the whole dome toward the fog color, lightning flashes it white and
// a blood moon stains the night red. Colors come in three's linear working
// space; the output is converted like any other material's.

import { BackSide, Color, ShaderMaterial, Vector3 } from "three";
import { SKY_DEPTH_TEST } from "./sky-layer";

const SKY_DOME_VERTEX_SHADER = /* glsl */ `
varying vec3 vDirection;

void main() {
  vDirection = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SKY_DOME_FRAGMENT_SHADER = /* glsl */ `
uniform vec3 uHorizon;
uniform vec3 uZenith;
uniform vec3 uGlowColor;
uniform float uGlowStrength;
uniform vec3 uSunDirection;
uniform vec3 uFogColor;
uniform float uHaze;
uniform float uFlash;
uniform float uBloodMoon;

varying vec3 vDirection;

void main() {
  vec3 direction = normalize(vDirection);
  float height = direction.y;
  // The pale horizon band hugs the skyline; the zenith color takes over above
  float rise = pow(clamp(height, 0.0, 1.0), 0.5);
  vec3 color = mix(uHorizon, uZenith, rise);

  // The dusk glow: strongest low in the sky toward the sun's bearing
  vec2 toward = normalize(direction.xz + vec2(1e-5));
  vec2 sunward = normalize(uSunDirection.xz + vec2(1e-5));
  float facing = max(dot(toward, sunward), 0.0);
  float low = exp(-max(height + 0.04, 0.0) * 5.0);
  float glow = uGlowStrength * low * (0.22 + 0.78 * facing * facing * facing);
  color = mix(color, uGlowColor, clamp(glow, 0.0, 1.0) * 0.85);

  // A blood moon stains the night sky red, deepest overhead
  vec3 blood = vec3(0.32, 0.02, 0.015) * (0.35 + 0.65 * rise);
  color = mix(color, blood, uBloodMoon * 0.55);

  color = mix(color, uFogColor, clamp(uHaze, 0.0, 1.0));
  color += uFlash * vec3(0.55, 0.6, 0.75);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

export interface ISkyDomeUniforms {
  [uniform: string]: { value: unknown };
  uHorizon: { value: Color };
  uZenith: { value: Color };
  uGlowColor: { value: Color };
  /** How strongly the dusk glow shows, in [0, 1]. */
  uGlowStrength: { value: number };
  /** Unit vector toward the sun (the glow pools under its bearing). */
  uSunDirection: { value: Vector3 };
  uFogColor: { value: Color };
  /** How far the dome is washed toward the fog color, in [0, 1]. */
  uHaze: { value: number };
  /** A lightning flash's brightness, in [0, 1]. */
  uFlash: { value: number };
  /** How strongly a blood moon stains the night, in [0, 1]. */
  uBloodMoon: { value: number };
}

export type SkyDomeMaterial = ShaderMaterial & { uniforms: ISkyDomeUniforms };

export function createSkyDomeMaterial(): SkyDomeMaterial {
  const uniforms: ISkyDomeUniforms = {
    uHorizon: { value: new Color() },
    uZenith: { value: new Color() },
    uGlowColor: { value: new Color() },
    uGlowStrength: { value: 0 },
    uSunDirection: { value: new Vector3(0, 1, 0) },
    uFogColor: { value: new Color() },
    uHaze: { value: 0 },
    uFlash: { value: 0 },
    uBloodMoon: { value: 0 },
  };
  return new ShaderMaterial({
    uniforms,
    vertexShader: SKY_DOME_VERTEX_SHADER,
    fragmentShader: SKY_DOME_FRAGMENT_SHADER,
    // Seen from inside, the first of the sky layer, behind the world (see sky-layer.ts)
    side: BackSide,
    transparent: false,
    depthTest: SKY_DEPTH_TEST,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  }) as SkyDomeMaterial;
}

/** How strongly a blood moon stains the sky: at night, while the moon shows. */
export function getBloodMoonStain(blood_moon: boolean, daylight: number, moon_visibility: number): number {
  if (!blood_moon) {
    return 0;
  }
  return Math.min(1, Math.max(0, (1 - daylight) * moon_visibility));
}
