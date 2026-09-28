import type { z as zod } from "zod";
import { createInventoryItemSchema } from "@/Inventory/InventoryItemSchema";
import type { IInventoryItem } from "@/Inventory/IInventoryItem";
import { equipmentSlotIds, type EquipmentSlotId } from "./EquipmentSlotId";

/**
 * What a player wears: one item stack (always of one) or nothing per
 * equipment slot. Kept apart from the inventory's slots, Minecraft-style,
 * so worn gear takes no pocket space and a `keep_equipment` death never
 * spills it. Lives in the game state per player, travels to every client
 * in the world (everyone sees what everyone wears) and is persisted with
 * the character.
 */
export function createEquipmentStateSchema(z: typeof zod) {
  const worn = createInventoryItemSchema(z).nullable();
  return z
    .object(
      Object.fromEntries(equipmentSlotIds.map((slot) => [slot, worn])) as Record<
        EquipmentSlotId,
        typeof worn
      >,
    )
    .strict();
}

export type EquipmentState = Record<EquipmentSlotId, IInventoryItem | null>;

export function createEmptyEquipment(): EquipmentState {
  return Object.fromEntries(
    equipmentSlotIds.map((slot) => [slot, null]),
  ) as EquipmentState;
}
