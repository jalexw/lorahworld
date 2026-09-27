import type { PlayerStatId } from "@/PlayerStats/PlayerStatId";
import type { EquipmentSlotId } from "./EquipmentSlotId";

/**
 * What makes an item type wearable: the slot it occupies and how the client
 * paints it. Lives on the item type's registry entry (`wearable`), so an
 * item is clothing or armour by data, and the equipment operations, the
 * inventory menu, the character editor's dress-up and the wiki all read it.
 *
 * Armour is the same thing with stat bonuses: `stat_bonuses` names the stats
 * a worn piece raises (the character sheet and combat formulas will read
 * the equipped pieces' bonuses once armour exists — nothing does yet, so
 * leave it unset until then rather than promising a bonus that is not
 * applied).
 */
export interface WearableDefinition {
  readonly slot: EquipmentSlotId;
  /**
   * Whether the item takes a dye: a tintable item instance carries a
   * `color`, and the client draws it in that colour (falling back to
   * `default_color`). A character's first-join clothes are tintable pieces
   * dyed their appearance's default colours.
   */
  readonly tintable: boolean;
  /** The colour the item is drawn in when its instance carries no `color`. */
  readonly default_color: string;
  /** Stat bonuses granted while worn (armour); see the note above. */
  readonly stat_bonuses?: Partial<Record<PlayerStatId, number>>;
}
