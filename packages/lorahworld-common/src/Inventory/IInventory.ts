import type { IInventoryItem } from "./IInventoryItem";

export interface IInventory {
  player_id: string;
  items: IInventoryItem[];
}
