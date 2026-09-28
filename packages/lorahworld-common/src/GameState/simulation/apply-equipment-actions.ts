// apply-equipment-actions.ts
//
// Server-side resolution of the equipment inputs a player sends: wearing an
// item out of their inventory and taking a worn item off into it. Like the
// inventory moves, malformed requests throw (the socket layer already
// validated the wire schema) and ineffective ones are ignored. Both log an
// `inventoryUpdated` (the owner's pockets changed) and an
// `equipmentUpdated` (the whole world redraws the character).

import type { EquipItemRequest } from "@/SocketEvents/EquipItemRequest";
import type { UnequipItemRequest } from "@/SocketEvents/UnequipItemRequest";
import {
  equipFromInventorySlot,
  unequipToInventory,
  type IEquipmentChange,
} from "@/Equipment/equipment-ops";
import isValidUuid from "@/isValidUuid";
import type { IDroppedItemSimulationOpts } from "./dropped-items";

function applyEquipmentChange(
  opts: IDroppedItemSimulationOpts,
  uid: string,
  change: IEquipmentChange | null,
): void {
  const { state } = opts;
  const inventory = state.player_inventories[uid];
  if (!change || !inventory) {
    return;
  }
  inventory.slots = change.slots;
  state.player_equipment[uid] = change.equipment;
  opts.log({ kind: "inventoryUpdated", uid });
  opts.log({ kind: "equipmentUpdated", uid });
}

export function resolveEquipItem(
  opts: IDroppedItemSimulationOpts,
  request: EquipItemRequest,
): void {
  const { state } = opts;
  if (request.type !== "equipItem") {
    throw new TypeError(
      "Invalid request instance for equipping! type !== 'equipItem'",
    );
  }
  if (!isValidUuid(request.uid)) {
    throw new TypeError("Invalid user ID for equipping!");
  }
  const inventory = state.player_inventories[request.uid];
  const equipment = state.player_equipment[request.uid];
  if (!inventory || !equipment) {
    return;
  }
  applyEquipmentChange(
    opts,
    request.uid,
    equipFromInventorySlot(inventory.slots, equipment, request.inventory_slot),
  );
}

export function resolveUnequipItem(
  opts: IDroppedItemSimulationOpts,
  request: UnequipItemRequest,
): void {
  const { state } = opts;
  if (request.type !== "unequipItem") {
    throw new TypeError(
      "Invalid request instance for unequipping! type !== 'unequipItem'",
    );
  }
  if (!isValidUuid(request.uid)) {
    throw new TypeError("Invalid user ID for unequipping!");
  }
  const inventory = state.player_inventories[request.uid];
  const equipment = state.player_equipment[request.uid];
  if (!inventory || !equipment) {
    return;
  }
  applyEquipmentChange(
    opts,
    request.uid,
    unequipToInventory(
      inventory.slots,
      equipment,
      request.equipment_slot,
      request.to_slot,
    ),
  );
}
