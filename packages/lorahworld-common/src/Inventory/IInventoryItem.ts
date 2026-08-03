import type { ItemTypeId } from "./ItemTypeId";

/** A single item instance living in some inventory slot. */
export interface IInventoryItem {
  type: 'item';
  item_id: string;
  created_at: number;
  item_type_id: ItemTypeId;
}
