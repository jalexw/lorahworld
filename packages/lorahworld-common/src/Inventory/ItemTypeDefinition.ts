import type { ItemTypeId } from "./ItemTypeId";
import type { ItemUseAction } from "./ItemUseAction";
import type { MiningSpeedTable } from "./block-breaking";
import type { WearableDefinition } from "@/Equipment/WearableDefinition";
import type { IItemAbilitySlots } from "./item-ability-slots";
import type { IItemSpellFocus } from "./item-spell-focus";
import type { IHeldItemLight } from "./held-light";

/**
 * Static metadata shared by every item of a given type.
 *
 * The 3D model shown while a character holds an item of this type is defined
 * client-side (each item type registers its own React Three Fiber component),
 * so this definition only carries data that is meaningful on both sides of
 * the wire.
 */
export interface ItemTypeDefinition {
  item_type_id: ItemTypeId;
  /** Human-readable name shown in the hotbar and item pickers. */
  display_name: string;
  description: string;
  /**
   * Public asset path (relative to the client's web root) of the pixel art
   * icon representing this item type in the hotbar.
   */
  icon_path: string;
  /**
   * How many items of this type one inventory slot holds. Tools and weapons
   * stack to one; building blocks stack Minecraft-style.
   */
  max_stack_size: number;
  /**
   * What happens when this item is used while equipped. Omitted for items
   * that do nothing on use.
   */
  use_action?: ItemUseAction;
  /**
   * How many times faster than a bare hand this item breaks blocks of each
   * material it lists (an axe on wood). Materials it does not list break at
   * the bare-hand rate; omitted entirely for items that are not tools.
   */
  mining_speed?: MiningSpeedTable;
  /**
   * For clothing and armour: the equipment slot it is worn in and how it
   * is painted (see `@/Equipment`). A wearable item's `use_action` is
   * `equip`, so right click puts it on from the hotbar.
   */
  wearable?: WearableDefinition;
  /**
   * For weapons that can be taught abilities (the staves, the sword): the
   * skill tree whose ability skills they hold and how many at once. Using
   * such a weapon cycles between its own ability (its `use_action`'s spell
   * or strike) and the bound ones (see `@/ItemAbilities`).
   */
  ability_slots?: IItemAbilitySlots;
  /**
   * For spell foci: whether it is a staff or a wand, and so how it shapes
   * the spells cast through it (see `item-spell-focus.ts`). A spell item
   * without one casts like a staff.
   */
  spell_focus?: IItemSpellFocus;
  /**
   * For light sources (the torch): the light it gives off while held,
   * lighting the area round its bearer (see `held-light.ts`).
   */
  held_light?: IHeldItemLight;
}
