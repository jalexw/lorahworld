import type { IInventoryItem } from "./IInventoryItem";
import type { ItemTypeId } from "./ItemTypeId";

export abstract class Item implements IInventoryItem {
  public readonly type: 'item' = 'item';

  public constructor(
    public readonly item_type_id: ItemTypeId,
    public readonly item_id: string,
    public readonly created_at: number,
    public readonly quantity: number = 1,
  ) {}
}

export { Item as InventoryItem };
