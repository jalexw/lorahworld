import type { ComponentType } from "react";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import type { WearableModelProps } from "./WearableModelProps";
import WizardHatModel from "./wearables/WizardHatModel";
import { WIZARD_HAT_COVERING, WIZARD_HAT_TIP_Y } from "./wearables/wizard-hat-geometry";
import StrawHatModel from "./wearables/StrawHatModel";
import { STRAW_HAT_COVERING, STRAW_HAT_TOP_Y } from "./wearables/straw-hat-geometry";
import type { HeadCovering } from "@/game/character/CharacterModel/hair-under-hat";

/** How a head-worn item is drawn, how tall it is, and what it covers. */
export interface HeadWearableModelRegistryEntry {
  readonly Model: ComponentType<WearableModelProps>;
  /** The item's highest point in head space, for overhead UI to clear. */
  readonly top_y: number;
  /**
   * The inside of its crown, which the wearer's hair is tucked into (and
   * which the head must fit inside) so nothing pokes through it. Required:
   * a new hat or helmet must say what it covers.
   */
  readonly covering: HeadCovering;
}

/**
 * The client-side half of the wearables: items worn on the head are
 * geometry hung in the rig's head space, one model per item type here.
 * Shirts and shoes are *paint* — the rig's body parts take their colours
 * from the loadout through `resolveOutfitColors` — and legwear is paint
 * cut to a style (trousers of a fit and length, or a skirt hung from the
 * waistband: `legwear-styles.ts`), so neither needs a model. A head
 * wearable without an entry here is a type error.
 */
export const HEAD_WEARABLE_MODELS: Partial<
  Record<ItemTypeId, HeadWearableModelRegistryEntry>
> & Record<"wizard_hat" | "straw_hat", HeadWearableModelRegistryEntry> = {
  wizard_hat: { Model: WizardHatModel, top_y: WIZARD_HAT_TIP_Y, covering: WIZARD_HAT_COVERING },
  straw_hat: { Model: StrawHatModel, top_y: STRAW_HAT_TOP_Y, covering: STRAW_HAT_COVERING },
};

export function getHeadWearableModel(
  item_type_id: ItemTypeId,
): HeadWearableModelRegistryEntry | null {
  return HEAD_WEARABLE_MODELS[item_type_id] ?? null;
}
