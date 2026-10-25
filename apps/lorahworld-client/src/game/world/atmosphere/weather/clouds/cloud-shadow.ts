// cloud-shadow.ts
//
// How dark the clouds' shadows fall on the terrain: a share of the sun's
// (directional) light taken under a cloud, by day only, and only while the
// sky has gaps for the sun to shine through — under a solid storm deck the
// whole land is in shade already (the weather dims the light), so patchy
// shadows would only darken it twice. Nothing at night, in a cavern (no
// clouds) or where the sun's light is faint. Pure.

/** The share of sunlight the heart of a cloud takes at most. */
export const CLOUD_SHADOW_MAX_STRENGTH = 0.6 as const satisfies number;

export interface ICloudShadowInputs {
  daylight: number;
  directional_intensity: number;
  cloud_cover: number;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t: number = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** The cloud shadows' strength in [0, CLOUD_SHADOW_MAX_STRENGTH]. */
export function resolveCloudShadowStrength(inputs: ICloudShadowInputs): number {
  const cover: number = Number.isFinite(inputs.cloud_cover) ? inputs.cloud_cover : 0;
  const day: number = smoothstep(0.15, 0.55, Number.isFinite(inputs.daylight) ? inputs.daylight : 0);
  const sun: number = Math.min(1, Math.max(0, inputs.directional_intensity / 0.45));
  const gaps: number = 1 - smoothstep(0.85, 1, cover);
  const clouds: number = smoothstep(0, 0.08, cover);
  return CLOUD_SHADOW_MAX_STRENGTH * day * (Number.isFinite(sun) ? sun : 0) * gaps * clouds;
}
