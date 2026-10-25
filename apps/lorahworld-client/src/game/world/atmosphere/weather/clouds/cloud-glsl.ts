// cloud-glsl.ts
//
// The clouds' shaders (see `cloud-material.ts` for the material and its
// uniforms). The vertex shader hands each pixel its direction from the
// camera — the sky sphere is centred on it. The fragment shader finds where
// that line of sight enters and leaves the cloud layer's slab, walks the
// cloud field's cells between the two points (a 2D grid walk, all in cells:
// the camera at (uOrigin.x, uHeight, uOrigin.y), the slab between heights 0
// and THICKNESS) until it meets a clouded one, and shades the face it hit.

import { CLOUD_FIELD_SIZE } from "@/game/world/textures/cloud-cells";
import { CLOUD_CELL_SIZE, CLOUD_FADE_END, CLOUD_FADE_START, CLOUD_THICKNESS } from "./cloud-layer";

/** Most cells one line of sight steps through before giving up. */
export const CLOUD_MAX_STEPS = 24 as const satisfies number;

function glslFloat(value: number): string {
  return Number.isInteger(value) ? `${value}.0` : `${value}`;
}

export const CLOUD_VERTEX_SHADER = /* glsl */ `
varying vec3 vDirection;

void main() {
  vDirection = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const CLOUD_FRAGMENT_SHADER = /* glsl */ `
#define FIELD_SIZE ${glslFloat(CLOUD_FIELD_SIZE)}
#define CELL_SIZE ${glslFloat(CLOUD_CELL_SIZE)}
#define THICKNESS ${glslFloat(CLOUD_THICKNESS / CLOUD_CELL_SIZE)}
#define FADE_START ${glslFloat(CLOUD_FADE_START)}
#define FADE_END ${glslFloat(CLOUD_FADE_END)}
#define MAX_T ${glslFloat(CLOUD_FADE_END / CLOUD_CELL_SIZE)}
#define MAX_STEPS ${CLOUD_MAX_STEPS}

uniform sampler2D uCells;
uniform sampler2D uCellsSmooth;
uniform vec2 uOrigin;
uniform float uHeight;
uniform float uCover;
uniform vec3 uTop;
uniform vec3 uBottom;
uniform vec3 uGlowColor;
uniform float uGlowStrength;
uniform vec3 uSunDirection;
uniform vec3 uHorizon;
uniform vec3 uFogColor;
uniform float uHaze;
uniform float uFlash;
uniform vec2 uFlashDirection;
uniform float uFlashFocus;
uniform float uOpacity;

varying vec3 vDirection;

void main() {
  // Everything below is in cells, the camera at (uOrigin.x, uHeight, uOrigin.y)
  // and the slab between heights 0 and THICKNESS
  vec3 rd = normalize(vDirection);
  float t0;
  float t1;
  int face; // 0 underside, 1 top, 2 x side, 3 z side, 4 inside a cloud
  if (abs(rd.y) < 1e-5) {
    if (uHeight < 0.0 || uHeight > THICKNESS) discard;
    t0 = 0.0;
    t1 = MAX_T;
    face = 4;
  } else {
    float ta = -uHeight / rd.y;
    float tb = (THICKNESS - uHeight) / rd.y;
    float tNear = min(ta, tb);
    t1 = min(max(ta, tb), MAX_T);
    t0 = max(tNear, 0.0);
    face = tNear > 0.0 ? (rd.y > 0.0 ? 0 : 1) : 4;
  }
  if (t0 >= t1) discard;

  // Walk the cells the ray crosses inside the slab
  vec2 p = uOrigin + rd.xz * t0;
  vec2 cell = floor(p);
  vec2 stepDir = sign(rd.xz);
  vec2 tDelta = 1.0 / max(abs(rd.xz), vec2(1e-6));
  vec2 tMax = mix(vec2(1e9), t0 + (stepDir * (cell - p) + max(stepDir, 0.0)) * tDelta, abs(stepDir));
  float t = t0;
  vec4 texel = vec4(1.0);
  bool hit = false;
  for (int i = 0; i < MAX_STEPS; i++) {
    texel = textureLod(uCells, (cell + 0.5) / FIELD_SIZE, 0.0);
    if (texel.r < uCover) {
      hit = true;
      break;
    }
    if (tMax.x < tMax.y) {
      t = tMax.x;
      tMax.x += tDelta.x;
      cell.x += stepDir.x;
      face = 2;
    } else {
      t = tMax.y;
      tMax.y += tDelta.y;
      cell.y += stepDir.y;
      face = 3;
    }
    if (t >= t1) break;
  }
  if (!hit) discard;

  vec2 toward = normalize(rd.xz + vec2(1e-5));
  vec2 sunward = normalize(uSunDirection.xz + vec2(1e-5));
  vec3 color;
  float glowWeight;
  float flashWeight;
  if (face == 1) {
    color = uTop;
    glowWeight = 0.45;
    flashWeight = 0.45;
  } else {
    // Thick clouds are darker underneath: how far into a cloud mass the
    // point is, read smoothly across cells (low ranks are the hearts)
    vec2 hitPoint = uOrigin + rd.xz * t;
    float smoothRank = textureLod(uCellsSmooth, hitPoint / FIELD_SIZE, 0.0).r;
    float core = clamp((uCover - smoothRank) / max(uCover, 0.05), 0.0, 1.0);
    if (face >= 2 && face <= 3) {
      vec2 normal = face == 2 ? vec2(-stepDir.x, 0.0) : vec2(0.0, -stepDir.y);
      float sunSide = dot(normal, sunward);
      color = mix(uBottom, uTop, (face == 2 ? 0.66 : 0.56) + 0.14 * sunSide) * (1.0 - 0.12 * core);
      glowWeight = 0.75 + 0.25 * sunSide;
      flashWeight = 0.7;
    } else {
      color = uBottom * mix(1.2, 0.72, core);
      glowWeight = 1.0;
      flashWeight = 1.0;
    }
  }
  color *= 0.97 + 0.06 * texel.g;

  // The dusk glow lights the clouds toward the low sun, undersides most
  float facing = max(dot(toward, sunward), 0.0);
  float glow = clamp(uGlowStrength * glowWeight * (0.3 + 0.7 * facing * facing), 0.0, 1.0);
  color = mix(color, color * 0.45 + uGlowColor * 0.85, glow * 0.8);

  // Lightning flashes them from below, brightest toward the strike
  float flashFacing = mix(1.0, 0.3 + 0.7 * max(dot(toward, uFlashDirection), 0.0), uFlashFocus);
  color += uFlash * flashWeight * flashFacing * vec3(0.8, 0.8, 0.95);

  // Far clouds take the horizon's colour and fade out into the sky; murk
  // (rain, a storm's gloom) greys them, the far ones most, and fog hides them
  float distance = t * CELL_SIZE;
  float farness = smoothstep(FADE_START * 0.3, FADE_END, distance);
  color = mix(color, uHorizon, farness * 0.75);
  float murk = smoothstep(0.45, 0.85, uHaze) * mix(0.25, 1.0, farness);
  color = mix(color, uFogColor, murk);
  float alpha = uOpacity
    * (1.0 - smoothstep(FADE_START, FADE_END, distance))
    * (1.0 - smoothstep(0.7, 0.9, uHaze));
  gl_FragColor = vec4(color, alpha);
  #include <colorspace_fragment>
}
`;
