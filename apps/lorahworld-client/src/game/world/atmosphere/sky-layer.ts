// sky-layer.ts
//
// How the sun and the stars are drawn behind everything else. They sit on a
// sphere around the camera (moving with it, so they stay infinitely far away
// as far as the player can tell) and are drawn first in the opaque pass —
// straight after the sky color is cleared — without reading or writing depth,
// so terrain, blocks, trees and everything else in the world paint over them.
// Their materials stay out of the transparent pass (`transparent: false`)
// because that pass draws after the world and would put them in front of it;
// a blending mode other than three's `NormalBlending` keeps their alpha
// blending anyway (see `SunRenderer` and `star-material.ts`).

/** Render order for sky objects: before anything else in the opaque pass. */
export const SKY_RENDER_ORDER = -1000 as const satisfies number;

/**
 * The sun draws after the stars — its glow added onto the sky, then its disc
 * over that — so no star shows through it at dusk.
 */
export const SUN_GLOW_RENDER_ORDER: number = SKY_RENDER_ORDER + 1;
export const SUN_DISC_RENDER_ORDER: number = SKY_RENDER_ORDER + 2;

/**
 * Radius of the sky sphere around the camera, in world units. Depth is never
 * tested against it, so it only has to sit inside the camera's far plane.
 */
export const SKY_DISTANCE = 500 as const satisfies number;
