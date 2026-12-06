// scene-lighting.ts
//
// The scene's lighting as it is this frame — the sky's diffuse light, the
// directional light (the sun by day, the moon by night), the direction it
// comes from and its colour, and the sky's colour — written by
// `SceneLights` every frame, for materials that light themselves in their
// own shaders (the water) to follow the time of day and the weather like
// everything lit by three.js does.

import { Color, Vector3 } from "three";

/**
 * Where the scene's directional light shone from before it followed the
 * sky (towards the origin) — still where it shines from in a world with no
 * open sky.
 */
export const DIRECTIONAL_LIGHT_POSITION: readonly [number, number, number] = [10, 10, 5];

export interface ISceneLighting {
  /** The diffuse light on a face turned up (the hemisphere light's sky side). */
  ambient: number;
  /** The directional light's strength, as a luminance (its colour folded in). */
  directional: number;
  /** Unit vector towards the directional light. */
  readonly light_direction: Vector3;
  /** The directional light's colour, linear (warm at dusk, silver by moonlight). */
  readonly light_color: Color;
  /** The sky (and fog) colour, in three.js's linear working space. */
  readonly sky: Color;
  /**
   * How dark the directional light's shadows are, in [0, 1] — 0 while it is
   * too dim to cast any (a moonless night, a cavern) — whether or not the
   * scene draws shadow maps: the contact shadows hold back by it.
   */
  shadow_strength: number;
}

export const sceneLighting: ISceneLighting = {
  ambient: 0.8,
  directional: 1,
  light_direction: new Vector3(...DIRECTIONAL_LIGHT_POSITION).normalize(),
  light_color: new Color(1, 1, 1),
  sky: new Color("#87CEEB"),
  shadow_strength: 0,
};
