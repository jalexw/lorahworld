// flower-sprites.ts
//
// The crossed-plane sprites of every flower block type, one 16×16 pixel
// image per *look*: a flower with several looks (the wildflower's petal
// colours, the tulip's, the orchid's...) is drawn once per look and the
// block renderer picks a look per cell (see
// blocks/block-instance-placement.ts). Each flower's recipe lives in its own
// module under `flowers/`, assembled by `flowers/registry.ts` and keyed by
// the common package's FLOWER_BLOCK_TYPES so a flower without a sprite is a
// type error; the item icons under public/items are rendered from these
// same recipes by scripts/render-item-icons.ts.

export {
  STEM_PALETTE,
  looks,
  singleLook,
  type IFlowerSpriteDefinition,
} from "./flowers/shared";
export {
  FLOWER_PETAL_COLORS,
  FLOWER_VARIANTS,
  renderFlowerSprite,
  type FlowerVariant,
} from "./flowers/wildflower";
export { renderRoseSprite } from "./flowers/rose";
export {
  TULIP_PETAL_COLORS,
  TULIP_VARIANTS,
  renderTulipSprite,
  type TulipVariant,
} from "./flowers/tulip";
export { renderSunflowerSprite } from "./flowers/sunflower";
export { renderDaisySprite } from "./flowers/daisy";
export { renderBluebellSprite } from "./flowers/bluebell";
export { renderPoppySprite } from "./flowers/poppy";
export { renderLavenderSprite } from "./flowers/lavender";
export {
  DANDELION_HEAD_COLORS,
  DANDELION_VARIANTS,
  renderDandelionSprite,
  type DandelionVariant,
} from "./flowers/dandelion";
export { renderCornflowerSprite } from "./flowers/cornflower";
export {
  ORCHID_COLORS,
  ORCHID_VARIANTS,
  renderOrchidSprite,
  type OrchidVariant,
} from "./flowers/orchid";
export {
  LILY_COLORS,
  LILY_VARIANTS,
  renderLilySprite,
  type LilyVariant,
} from "./flowers/lily";
export { renderEdelweissSprite } from "./flowers/edelweiss";
export { renderNightshadeSprite } from "./flowers/nightshade";
export {
  FLOWER_SPRITES,
  getFlowerBlockVariantCount,
  renderFlowerBlockSprite,
} from "./flowers/registry";
