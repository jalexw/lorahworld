// sky-layer.ts
//
// How the sky dome, the sun, the moon, the stars and everything else in the
// sky are drawn behind the world. They sit on a sphere around the camera
// (moving with it, so they stay infinitely far away as far as the player can
// tell) and are drawn first in the opaque pass — straight after the sky
// color is cleared — without reading or writing depth, so terrain, blocks,
// trees and everything else in the world paint over them. Their materials
// stay out of the transparent pass (`transparent: false`) because that pass
// draws after the world and would put them in front of it; a blending mode
// other than three's `NormalBlending` keeps their alpha blending anyway (see
// `SunRenderer` and `star-material.ts`).
//
// Within the layer they draw back to front by render order: the dome's
// gradient first, then what shines through the sky (stars, aurora, shooting
// stars), then the sun and the moon over those, then the clouds over
// everything (and the lightning bolts in front of the clouds).

/** Render order for the stars: the base of the sky layer. */
export const SKY_RENDER_ORDER = -1000 as const satisfies number;

/** The sky dome's horizon-to-zenith gradient and dusk glow, under everything. */
export const SKY_DOME_RENDER_ORDER: number = SKY_RENDER_ORDER - 10;

/** Things that shine through the night sky, over the stars. */
export const AURORA_RENDER_ORDER: number = SKY_RENDER_ORDER + 1;
export const SHOOTING_STAR_RENDER_ORDER: number = SKY_RENDER_ORDER + 2;

/**
 * The sun draws after the stars — its glow added onto the sky, then its disc
 * over that — so no star shows through it at dusk; the moon likewise.
 */
export const SUN_GLOW_RENDER_ORDER: number = SKY_RENDER_ORDER + 3;
export const SUN_DISC_RENDER_ORDER: number = SKY_RENDER_ORDER + 4;
export const MOON_GLOW_RENDER_ORDER: number = SKY_RENDER_ORDER + 5;
export const MOON_DISC_RENDER_ORDER: number = SKY_RENDER_ORDER + 6;

/** Clouds cover everything above them; lightning bolts flash in front. */
export const CLOUD_RENDER_ORDER: number = SKY_RENDER_ORDER + 10;
export const LIGHTNING_BOLT_RENDER_ORDER: number = SKY_RENDER_ORDER + 11;

/**
 * Radius of the sky sphere around the camera, in world units. Depth is never
 * tested against it, so it only has to sit inside the camera's far plane.
 */
export const SKY_DISTANCE = 500 as const satisfies number;
