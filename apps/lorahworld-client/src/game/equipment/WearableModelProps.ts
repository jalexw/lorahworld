import type { HairStyle } from "@lorahworld/common/player";
import type { IWearablePattern } from "@lorahworld/common/Equipment";

/**
 * The props every head-worn wearable model takes: the colour the item is
 * drawn in (its dye, or the wearable's default — resolved by the rig from
 * the worn item through `getWornItemColor`), the print on it, if any, and
 * the wearer's hair style, which the pieces worn *on* the hair (a
 * headband, a bow, a crown) are fitted over (see `hair-fit.ts`); hats
 * press the hair down under them instead and ignore it. Models render in
 * head space inside the rig's `Head` (see `wearables/wizard-hat-geometry.ts`).
 */
export interface WearableModelProps {
  color: string;
  pattern?: IWearablePattern | null;
  hairStyle: HairStyle;
}
