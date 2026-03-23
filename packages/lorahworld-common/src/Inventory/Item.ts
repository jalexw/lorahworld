import type { IInventoryItem } from "./IInventoryItem";

export abstract class Item implements IInventoryItem {
  public readonly type: 'item' = 'item';

  public constructor(public readonly item_type_id: string, public readonly item_id: string, public readonly created_at: number) {}
}

export { Item as InventoryItem };
