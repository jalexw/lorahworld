// pixel-textures.ts
//
// Procedural pixel-art textures for the terrain and the voxel blocks. There
// are no texture asset files: every texture is a hand-authored *recipe* (a
// base colour plus a few noise-driven layers — speckles, grains, cracks,
// bark rings, scattered motifs like grass tufts and pebbles), rendered
// deterministically into an RGBA pixel buffer and brushed softly at the
// end, then wrapped into a three.js texture by `texture-factory.ts`.
// Keeping the pixel maths pure (no DOM, no three.js) is what makes it
// unit-testable in bun, exactly like the synthesized sound effects and
// animation clips.
//
// Textures are authored at a fixed pixel density (PIXELS_PER_WORLD_UNIT) and
// tile seamlessly: every layer wraps at the texture edge, so a 4-unit
// terrain texture repeated across a chunk and a 1-unit block face cut from
// the same recipe look like one continuous material. Terrain and block
// faces therefore share recipes — a dirt block matches the dirt cliff band
// it was quarried from. The cube blocks' own recipes (per face where a
// block differs top from side, like a log) live in block-face-textures.ts.
//
// A barrel over `pixel-textures/`: the image and its helpers
// (`pixel-image.ts`), the noise (`surface-noise.ts`), the recipe
// (`surface-recipe.ts`) and its renderer (`render-surface-texture.ts`) with
// its motif layer (`surface-motifs.ts`) and softening pass
// (`surface-softening.ts`), the ground's recipes
// (`terrain-texture-recipes.ts`) and the plant and decoration sprites
// (`ground-decoration-sprites.ts`, `stone-axe-sprite.ts`).

export {
  BLOCK_FACE_TEXTURE_SIZE,
  BLOCK_SPRITE_TEXTURE_SIZE,
  PIXELS_PER_WORLD_UNIT,
  TERRAIN_TEXTURE_SIZE,
  TERRAIN_TEXTURE_WORLD_SPAN,
} from "./pixel-textures/pixel-image";
export type { IPixelImage, RGB, RGBA } from "./pixel-textures/pixel-image";
export { tileableValueNoise } from "./pixel-textures/surface-noise";
export type { ISurfaceTextureRecipe } from "./pixel-textures/surface-recipe";
export { FLECK_BLEND, renderSurfaceTexture } from "./pixel-textures/render-surface-texture";
export {
  DRIFT,
  FALLEN_LEAF,
  GRASS_BLADES,
  GRASS_TUFT,
  MEADOW_FLOWER,
  MOTIF_BLEND,
  PEBBLE,
  motifPlacements,
} from "./pixel-textures/surface-motifs";
export type { ISurfaceMotif } from "./pixel-textures/surface-motifs";
export {
  DEFAULT_SURFACE_SOFTNESS,
  softenSurfacePixels,
} from "./pixel-textures/surface-softening";
export {
  TERRAIN_TEXTURE_RECIPES,
  renderTerrainTexture,
} from "./pixel-textures/terrain-texture-recipes";
export {
  renderBerriesSprite,
  renderBerryBushSprite,
  renderBushSprite,
  renderCampfireSprite,
  renderDeadBushSprite,
  renderStonesSprite,
  renderTallGrassSprite,
} from "./pixel-textures/ground-decoration-sprites";
export { renderStoneAxeSprite } from "./pixel-textures/stone-axe-sprite";
export { renderStonePickaxeSprite } from "./pixel-textures/stone-pickaxe-sprite";
export { rasterizeSprite } from "./sprite-raster";
