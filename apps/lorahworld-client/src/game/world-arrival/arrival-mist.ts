// arrival-mist.ts
//
// The mist the world is first seen through as the player arrives: the
// view fog drawn right in round the camera (and the sky washed toward it)
// as the loading screen fades, lifting to the world's own fog as the
// camera comes down — the land below emerging from it, and the edge of the
// streamed world still filling in hidden behind it. Folded into the
// atmosphere frame after it is resolved each frame (`WorldAtmosphere`),
// which recomputes the fog and the haze from scratch every frame, so this
// leaves nothing behind once the mist is gone. It only ever draws the fog
// in: a world whose own fog is already closer (a cavern, under water)
// keeps it. Pure but for mutating the frame it is given.

import type { IAtmosphereFrame } from "@/game/world/atmosphere/atmosphere-frame";

/** The fog at the mist's thickest, in world units (the high shot sits ~19 from the character). */
export const ARRIVAL_MIST_FOG_NEAR = 4 as const satisfies number;
export const ARRIVAL_MIST_FOG_FAR = 34 as const satisfies number;

/** How far the sky is washed toward the fog at the mist's thickest. */
export const ARRIVAL_MIST_HAZE = 0.85 as const satisfies number;

export type TArrivalMistFrame = Pick<IAtmosphereFrame, "fog_near" | "fog_far" | "haze">;

/** Draw this frame's fog in by `mist` (1 at its thickest, 0 none). */
export function applyArrivalMist(frame: TArrivalMistFrame, mist: number): void {
  if (!(mist > 0)) {
    return;
  }
  const m: number = Math.min(1, mist);
  const near: number = Math.min(frame.fog_near, ARRIVAL_MIST_FOG_NEAR);
  const far: number = Math.min(frame.fog_far, ARRIVAL_MIST_FOG_FAR);
  frame.fog_near += (near - frame.fog_near) * m;
  frame.fog_far += (far - frame.fog_far) * m;
  frame.haze = Math.max(frame.haze, ARRIVAL_MIST_HAZE * m);
}
