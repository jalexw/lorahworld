import type { ItemTypeId } from "./ItemTypeId";
import type { SkillId } from "@/SkillTrees/SkillId";

/**
 * A single stack of items living in some inventory slot (or lying on the
 * ground as a dropped item). Stacks of the same item type merge up to the
 * type's `max_stack_size`, so ten mined dirt blocks take one slot, not ten.
 */
export interface IInventoryItem {
  type: 'item';
  item_id: string;
  created_at: number;
  item_type_id: ItemTypeId;
  /** How many items this stack holds (always at least one). */
  quantity: number;
  /**
   * The dye of a tintable wearable (a hex colour); absent on anything else,
   * and on an undyed piece (drawn in its wearable's default colour). Stacks
   * only merge when their colours match.
   */
  color?: string;
  /**
   * The ability skills bound to a weapon that holds abilities (its item
   * type's `ability_slots`), in slot order — a fire staff's learned fire
   * spells, a sword's techniques. Absent on anything else, and on a weapon
   * with nothing bound. See `@/ItemAbilities`.
   */
  abilities?: SkillId[];
}
