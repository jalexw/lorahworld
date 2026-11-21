import type { PlayerStatId } from "@/PlayerStats/PlayerStatId";
import type { EquipmentSlotId } from "./EquipmentSlotId";
import type { IWearablePattern } from "./FabricPattern";

/**
 * What makes an item type wearable: the slot it occupies and how the client
 * paints it. Lives on the item type's registry entry (`wearable`), so an
 * item is clothing or armour by data, and the equipment operations, the
 * inventory menu, the character editor's dress-up and the wiki all read it.
 *
 * Armour is the same thing with stat bonuses: `stat_bonuses` names the stats
 * a worn piece raises — the iron armour raises Defense. The combat
 * formulas run on the stat block with the worn pieces' bonuses added
 * (`applyEquipmentStatBonuses`, read by `getPlayerStatsForCombat`), and the
 * character sheet shows them beside the earned value.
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
  /** Stat bonuses granted while worn (armour), added to the stat block in combat. */
  readonly stat_bonuses?: Partial<Record<PlayerStatId, number>>;
  /**
   * A print on the cloth (`FabricPattern.ts`): the motif in its own
   * colours over the piece's colour, which — on a tintable piece — is the
   * dye. Plain cloth has none.
   */
  readonly pattern?: IWearablePattern;
}
