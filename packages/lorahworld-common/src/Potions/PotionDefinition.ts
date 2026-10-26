import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { IStatusEffectGrant } from "@/StatusEffects/StatusEffectGrant";
import type { PotionId } from "./PotionId";

/**
 * Health a potion restores: `amount` paid out evenly over
 * `duration_seconds` — the same regeneration food starts (stacking with
 * it), only far quicker, so a draught mends in a breath or two rather
 * than at once.
 */
export interface IPotionHeal {
  readonly amount: number;
  readonly duration_seconds: number;
}

/**
 * The colours of a potion's liquid, lightest to darkest: what its icon is
 * painted with and what its held flask glows (hex `#rrggbb`).
 */
export interface IPotionColors {
  readonly light: string;
  readonly mid: string;
  readonly dark: string;
}

export interface IPotionDefinition {
  readonly potion_id: PotionId;
  /** The item a flask of it is (its use action is `drink` of this potion). */
  readonly item_type_id: ItemTypeId;
  /** "Potion of Healing". */
  readonly display_name: string;
  /** What it looks like and does, without numbers (the wiki quotes them). */
  readonly description: string;
  readonly colors: IPotionColors;
  /** Laid on the drinker (durations stretched by their alchemy skills). */
  readonly effects: readonly IStatusEffectGrant[];
  /** Health restored over a moment (scaled by the drinker's potency). */
  readonly heal?: IPotionHeal;
  /** Mana restored at once (scaled by the drinker's potency). */
  readonly restore_mana?: number;
}
