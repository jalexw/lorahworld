// apply-inventory-actions.ts
//
// Server-side resolution of the inventory inputs a player sends: reordering
// their own slots from the inventory menu, and throwing an item away (the Q
// key). Like the block edits, malformed requests throw (the socket layer
// already validated the wire schema) and ineffective ones are ignored.

import type { MoveInventoryItemRequest } from "@/SocketEvents/MoveInventoryItemRequest";
import type { DropInventoryItemRequest } from "@/SocketEvents/DropInventoryItemRequest";
import type { IInventoryItem } from "@/Inventory/IInventoryItem";
import {
  moveInventoryItem,
  removeFromInventorySlot,
} from "@/Inventory/inventory-slots";
import {
  THROWN_ITEM_FORWARD_SPEED,
  THROWN_ITEM_RELEASE_HEIGHT,
  THROWN_ITEM_UPWARD_SPEED,
} from "@/Inventory/DroppedItem";
import { getCharacterHeightScale } from "@/player/character-height";
import isValidUuid from "@/isValidUuid";
import isPlayerAlive from "../isPlayerAlive";
import {
  spawnDroppedItem,
  type IDroppedItemSimulationOpts,
} from "./dropped-items";

export function resolveMoveInventoryItem(
  opts: IDroppedItemSimulationOpts,
  request: MoveInventoryItemRequest,
): void {
  const { state } = opts;
  if (request.type !== "moveInventoryItem") {
    throw new TypeError(
      "Invalid request instance for inventory move! type !== 'moveInventoryItem'",
    );
  }
  if (!isValidUuid(request.uid)) {
    throw new TypeError("Invalid user ID for inventory move!");
  }
  const inventory = state.player_inventories[request.uid];
  if (!inventory) {
    return;
  }
  const slots = moveInventoryItem(
    inventory.slots,
    request.from_slot,
    request.to_slot,
  );
  if (slots.every((slot, index) => slot === inventory.slots[index])) {
    return; // nothing moved
  }
  inventory.slots = slots;
  opts.log({ kind: "inventoryUpdated", uid: request.uid });
}

/**
 * Throw items out of a slot: they leave from chest height in the direction
 * the player faces, and can be picked back up after a short delay.
 */
export function resolveDropInventoryItem(
  opts: IDroppedItemSimulationOpts,
  request: DropInventoryItemRequest,
): void {
  const { state } = opts;
  if (request.type !== "dropInventoryItem") {
    throw new TypeError(
      "Invalid request instance for inventory drop! type !== 'dropInventoryItem'",
    );
  }
  if (!isValidUuid(request.uid)) {
    throw new TypeError("Invalid user ID for inventory drop!");
  }
  const uid: string = request.uid;
  if (!isPlayerAlive(state, uid)) {
    return;
  }
  const movement = state.player_positions[uid];
  const inventory = state.player_inventories[uid];
  if (!movement || !inventory) {
    return;
  }
  const { slots, removed } = removeFromInventorySlot(
    inventory.slots,
    request.slot,
    request.quantity,
  );
  const thrown: IInventoryItem | null = removed;
  if (!thrown) {
    return;
  }
  inventory.slots = slots;
  opts.log({ kind: "inventoryUpdated", uid });

  // Same convention as the melee/cast aim: yaw 0 faces +Z, positive yaw
  // turns toward +X
  const forwardX: number = Math.sin(request.yaw);
  const forwardZ: number = Math.cos(request.yaw);
  const heightScale: number = getCharacterHeightScale(
    state.player_appearances[uid],
  );
  const [px, py, pz] = movement.position;
  spawnDroppedItem(opts, {
    item_type_id: thrown.item_type_id,
    quantity: thrown.quantity,
    position: [
      px + forwardX * 0.5,
      py + THROWN_ITEM_RELEASE_HEIGHT * heightScale,
      pz + forwardZ * 0.5,
    ],
    velocity: [
      forwardX * THROWN_ITEM_FORWARD_SPEED + movement.velocity[0],
      THROWN_ITEM_UPWARD_SPEED,
      forwardZ * THROWN_ITEM_FORWARD_SPEED + movement.velocity[2],
    ],
    origin: "thrown",
    dropped_by_uid: uid,
  });
}
