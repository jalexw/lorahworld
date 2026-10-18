// scene-lighting.ts
//
// The scene's lighting as it is this frame — the ambient and sun-light
// intensities, the direction the light comes from and the sky's colour —
// written by `WorldAtmosphere` every frame as it eases them, for materials
// that light themselves in their own shaders (the water) to follow the
// time of day and the weather like everything lit by three.js does.

import { Color, Vector3 } from "three";

/** Where the scene's directional light shines from (towards the origin). */
export const DIRECTIONAL_LIGHT_POSITION: readonly [number, number, number] = [10, 10, 5];

export interface ISceneLighting {
  ambient: number;
  directional: number;
  /** Unit vector towards the directional light. */
  readonly light_direction: Vector3;
  /** The sky (and fog) colour, in three.js's linear working space. */
  readonly sky: Color;
}

export const sceneLighting: ISceneLighting = {
  ambient: 0.8,
  directional: 1,
  light_direction: new Vector3(...DIRECTIONAL_LIGHT_POSITION).normalize(),
  sky: new Color("#87CEEB"),
};
