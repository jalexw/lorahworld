import type { ItemTypeId } from "./ItemTypeId";
import type { ItemUseAction } from "./ItemUseAction";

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
}
