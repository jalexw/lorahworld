import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { DyeId } from "./DyeId";

/** One dye: the colour it lays on cloth, and the item it is carried as. */
export interface IDyeDefinition {
  readonly dye_id: DyeId;
  /** The item that is this dye (a pouch of it, in the inventory). */
  readonly item_type_id: ItemTypeId;
  /** "Red Dye". */
  readonly display_name: string;
  /** What it is ground from, in words; the wiki quotes the recipes besides. */
  readonly description: string;
  /**
   * The hex colour a garment dyed with it takes — what its icon's powder
   * and the dyed cloth are drawn in.
   */
  readonly color: string;
}
