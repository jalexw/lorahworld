// sky-layer.ts
//
// How the sky dome, the sun, the moon, the stars and everything else in the
// sky are drawn behind the world. They sit on a sphere around the camera
// (moving with it, so they stay infinitely far away as far as the player can
// tell) and are drawn in the opaque pass *after* the world (a render order
// above everything else's), depth-tested against it but writing no depth of
// their own: the world has already filled the depth buffer wherever it
// stands, so the sky is only shaded where it actually shows — on a software
// renderer (the PR screenshot bot's) shading the whole screen for every sky
// layer, then painting the world over most of it, was a large share of the
// frame. The sphere sits inside the camera's far plane and beyond anything
// the fog lets the player see, so nothing in the world is ever behind it.
// Their materials stay out of the transparent pass (`transparent: false`)
// so the world's own see-through things (water, leaves, spell effects) draw
// over them; a blending mode other than three's `NormalBlending` keeps
// their alpha blending anyway (see `SunRenderer` and `star-material.ts`).
//
// Within the layer they draw back to front by render order: the dome's
// gradient first, then what shines through the sky (stars, aurora, shooting
// stars), then the sun and the moon over those, then the clouds over
// everything (and the lightning bolts in front of the clouds).

/** Sky materials test depth against the world (which has drawn already) but write none. */
export const SKY_DEPTH_TEST = true as const satisfies boolean;

/** Render order for the stars: the base of the sky layer, after the world's. */
export const SKY_RENDER_ORDER = 1000 as const satisfies number;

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
 * Radius of the sky sphere around the camera, in world units: inside the
 * camera's far plane, and beyond the farthest the fog lets anything show
 * (the streamed world's radius), so the world always tests in front of it.
 */
export const SKY_DISTANCE = 500 as const satisfies number;
