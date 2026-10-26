// effect-sprites.ts
//
// The icons of the status effects (see @lorahworld/common/StatusEffects),
// hand-drawn as 16×16 palette sprites in the colours of the school whose
// spells lay them, and rendered into public/effects by
// `scripts/render-item-icons.ts` for the HUD's status bar and the wiki. One
// module per family under `effect-sprites/`.

import type { StatusEffectId } from "@lorahworld/common/StatusEffects";
import { MOVEMENT_EFFECT_ICONS } from "./effect-sprites/movement";
import { DEFENCE_EFFECT_ICONS } from "./effect-sprites/defence";
import { POWER_EFFECT_ICONS } from "./effect-sprites/power";
import { MOB_DEBUFF_EFFECT_ICONS } from "./effect-sprites/mob-debuffs";
import { SURVIVAL_EFFECT_ICONS } from "./effect-sprites/survival";
import type { EffectIconSprite } from "./effect-sprites/shared";

export type { EffectIconSprite } from "./effect-sprites/shared";

/** Every status effect's icon, keyed by effect id (see `StatusEffectDefinition.icon_path`). */
export const EFFECT_ICON_SPRITES: Record<StatusEffectId, EffectIconSprite> = {
  ...MOVEMENT_EFFECT_ICONS,
  ...DEFENCE_EFFECT_ICONS,
  ...POWER_EFFECT_ICONS,
  ...SURVIVAL_EFFECT_ICONS,
  ...MOB_DEBUFF_EFFECT_ICONS,
};
