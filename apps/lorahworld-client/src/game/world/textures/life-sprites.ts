// life-sprites.ts
//
// The sprites of the ambient life and drifting particles (`world/life/`):
// glows for fireflies, embers and cave dust, a puff of campfire smoke, a
// butterfly's wing and the falling leaf / cherry petal atlas. A barrel over
// `life-sprites/`, one module per kind.

export {
  DUST_MOTE_SPRITE_ROWS,
  EMBER_SPRITE_ROWS,
  FIREFLY_GLOW_RINGS,
  FIREFLY_GLOW_SPRITE_SIZE,
  renderDustMoteSprite,
  renderEmberSprite,
  renderFireflyGlowSprite,
  renderSteppedGlowSprite,
  renderWaterDropSprite,
  WATER_DROP_RINGS,
  WATER_DROP_SPRITE_SIZE,
  type IGlowRing,
} from "./life-sprites/glow-sprites";
export {
  renderSmokePuffSprite,
  smokePuffDepth,
  SMOKE_PUFF_LOBES,
  SMOKE_PUFF_SPRITE_SIZE,
  SMOKE_PUFF_STEPS,
} from "./life-sprites/smoke-puff-sprite";
export {
  BUTTERFLY_WING_SPRITE_PALETTE,
  BUTTERFLY_WING_SPRITE_ROWS,
  renderButterflyWingSprite,
} from "./life-sprites/butterfly-wing-sprite";
export {
  FALLING_LEAF_ATLAS_U,
  FALLING_LEAF_SPRITE_ROWS,
  FALLING_PETAL_ATLAS_U,
  FALLING_PETAL_SPRITE_ROWS,
  renderFallingFoliageAtlas,
} from "./life-sprites/falling-leaf-sprites";
