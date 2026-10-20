// effect-sprites/shared.ts — what the status effect icon modules share.

import type { IPixelImage } from "../pixel-textures";

/** Renders one status effect's 16×16 icon. */
export type EffectIconSprite = () => IPixelImage;
