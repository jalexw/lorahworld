import type { ComponentType } from "react";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import type { WearableModelProps } from "./WearableModelProps";
import WizardHatModel from "./wearables/WizardHatModel";
import { WIZARD_HAT_COVERING, WIZARD_HAT_TIP_Y } from "./wearables/wizard-hat-geometry";
import StrawHatModel from "./wearables/StrawHatModel";
import { STRAW_HAT_COVERING, STRAW_HAT_TOP_Y } from "./wearables/straw-hat-geometry";
import KnitCapModel from "./wearables/KnitCapModel";
import { KNIT_CAP_COVERING, KNIT_CAP_TOP_Y } from "./wearables/knit-cap-geometry";
import IronHelmetModel from "./wearables/IronHelmetModel";
import { IRON_HELMET_COVERING, IRON_HELMET_TOP_Y } from "./wearables/iron-helmet-geometry";
import HeadbandModel from "./wearables/hair-accessories/HeadbandModel";
import HairBowModel from "./wearables/hair-accessories/HairBowModel";
import HairRibbonModel from "./wearables/hair-accessories/HairRibbonModel";
import FlowerCrownModel from "./wearables/hair-accessories/FlowerCrownModel";
import TiaraModel from "./wearables/hair-accessories/TiaraModel";
import PrincessCrownModel from "./wearables/hair-accessories/PrincessCrownModel";
import type { HeadCovering } from "@/game/character/CharacterModel/hair-under-hat";

/** How a head-worn item is drawn, how tall it is, and what it covers. */
export interface HeadWearableModelRegistryEntry {
  readonly Model: ComponentType<WearableModelProps>;
  /**
   * The item's highest point in head space, for overhead UI to clear — for
   * a piece worn on the hair, on the tallest hair style it is fitted to.
   */
  readonly top_y: number;
  /**
   * The inside of its crown, which the wearer's hair is tucked into (and
   * which the head must fit inside) so nothing pokes through it — or null
   * for a piece worn *on* the hair (a headband, a bow, a crown), which
   * presses nothing down and is fitted over the wearer's own hair style
   * instead (`wearables/hair-accessories/`). Required: a new hat or helmet
   * must say what it covers.
   */
  readonly covering: HeadCovering | null;
}

/** How high the pieces worn on the hair reach, on the tallest hair (pinned by `hair-accessories.test.ts`). */
export const HAIR_ACCESSORY_TOP_Y = {
  headband: 1.42,
  hair_bow: 1.7,
  polka_dot_bow: 1.7,
  hair_ribbon: 1.45,
  flower_crown: 1.3,
  tiara: 1.5,
  princess_crown: 1.62,
} as const satisfies Record<string, number>;

/**
 * The client-side half of the wearables: items worn on the head are
 * geometry hung in the rig's head space, one model per item type here —
 * hats and helmets over the hair, and the pieces worn on it (headbands,
 * bows, the ribbon, the flower crown, the tiara and the princess crown).
 * Shirts and shoes are *paint* — the rig's body parts take their colours
 * from the loadout through `resolveOutfitColors` — and legwear is paint
 * cut to a style (trousers of a fit and length, or a skirt hung from the
 * waistband: `legwear-styles.ts`), so neither needs a model. A head
 * wearable without an entry here is a type error.
 */
export const HEAD_WEARABLE_MODELS: Partial<
  Record<ItemTypeId, HeadWearableModelRegistryEntry>
> &
  Record<
    | "wizard_hat"
    | "straw_hat"
    | "knit_cap"
    | "iron_helmet"
    | keyof typeof HAIR_ACCESSORY_TOP_Y,
    HeadWearableModelRegistryEntry
  > = {
  wizard_hat: { Model: WizardHatModel, top_y: WIZARD_HAT_TIP_Y, covering: WIZARD_HAT_COVERING },
  straw_hat: { Model: StrawHatModel, top_y: STRAW_HAT_TOP_Y, covering: STRAW_HAT_COVERING },
  knit_cap: { Model: KnitCapModel, top_y: KNIT_CAP_TOP_Y, covering: KNIT_CAP_COVERING },
  iron_helmet: { Model: IronHelmetModel, top_y: IRON_HELMET_TOP_Y, covering: IRON_HELMET_COVERING },
  headband: { Model: HeadbandModel, top_y: HAIR_ACCESSORY_TOP_Y.headband, covering: null },
  hair_bow: { Model: HairBowModel, top_y: HAIR_ACCESSORY_TOP_Y.hair_bow, covering: null },
  polka_dot_bow: { Model: HairBowModel, top_y: HAIR_ACCESSORY_TOP_Y.polka_dot_bow, covering: null },
  hair_ribbon: { Model: HairRibbonModel, top_y: HAIR_ACCESSORY_TOP_Y.hair_ribbon, covering: null },
  flower_crown: { Model: FlowerCrownModel, top_y: HAIR_ACCESSORY_TOP_Y.flower_crown, covering: null },
  tiara: { Model: TiaraModel, top_y: HAIR_ACCESSORY_TOP_Y.tiara, covering: null },
  princess_crown: { Model: PrincessCrownModel, top_y: HAIR_ACCESSORY_TOP_Y.princess_crown, covering: null },
};

export function getHeadWearableModel(
  item_type_id: ItemTypeId,
): HeadWearableModelRegistryEntry | null {
  return HEAD_WEARABLE_MODELS[item_type_id] ?? null;
}
