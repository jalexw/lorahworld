// registry.ts
//
// Every flower block type's sprite definition, keyed by the common
// package's FLOWER_BLOCK_TYPES so a flower without a sprite is a type error.

import type { FlowerBlockType } from "@lorahworld/common/Blocks";
import type { IPixelImage } from "../pixel-textures";
import { looks, singleLook, type IFlowerSpriteDefinition } from "./shared";
import { FLOWER_VARIANTS, renderFlowerSprite } from "./wildflower";
import { renderRoseSprite } from "./rose";
import { TULIP_VARIANTS, renderTulipSprite } from "./tulip";
import { renderSunflowerSprite } from "./sunflower";
import { renderDaisySprite } from "./daisy";
import { renderBluebellSprite } from "./bluebell";
import { renderPoppySprite } from "./poppy";
import { renderLavenderSprite } from "./lavender";
import { DANDELION_VARIANTS, renderDandelionSprite } from "./dandelion";
import { renderCornflowerSprite } from "./cornflower";
import { ORCHID_VARIANTS, renderOrchidSprite } from "./orchid";
import { LILY_VARIANTS, renderLilySprite } from "./lily";
import { renderEdelweissSprite } from "./edelweiss";
import { renderNightshadeSprite } from "./nightshade";

export const FLOWER_SPRITES: Record<FlowerBlockType, IFlowerSpriteDefinition> = {
  FLOWER: looks(FLOWER_VARIANTS, renderFlowerSprite),
  ROSE: singleLook(renderRoseSprite),
  TULIP: looks(TULIP_VARIANTS, renderTulipSprite),
  SUNFLOWER: singleLook(renderSunflowerSprite),
  DAISY: singleLook(renderDaisySprite),
  BLUEBELL: singleLook(renderBluebellSprite),
  POPPY: singleLook(renderPoppySprite),
  LAVENDER: singleLook(renderLavenderSprite),
  DANDELION: looks(DANDELION_VARIANTS, renderDandelionSprite),
  CORNFLOWER: singleLook(renderCornflowerSprite),
  ORCHID: looks(ORCHID_VARIANTS, renderOrchidSprite),
  LILY: looks(LILY_VARIANTS, renderLilySprite),
  EDELWEISS: singleLook(renderEdelweissSprite),
  NIGHTSHADE: singleLook(renderNightshadeSprite),
};

/** How many looks a flower block type is drawn with. */
export function getFlowerBlockVariantCount(block_type: FlowerBlockType): number {
  return FLOWER_SPRITES[block_type].variants.length;
}

/** The sprite of one look of a flower block type. */
export function renderFlowerBlockSprite(
  block_type: FlowerBlockType,
  variant_index: number = 0,
): IPixelImage {
  return FLOWER_SPRITES[block_type].render(variant_index);
}
