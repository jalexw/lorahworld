// apply-dye-item.ts
//
// Server-side resolution of `dyeItem`: one dye from a player's own
// inventory laid on a garment that takes a dye — a stack in their pockets
// or a piece they wear (see `@/Dyes/dyeing.ts`). Like the inventory moves,
// a malformed request throws (the socket layer already validated the wire
// schema) and an ineffective one — no dye in the slot, a target that takes
// no dye or is that colour already — is ignored, the dye kept. Logs an
// `inventoryUpdated` (the dye was spent, perhaps the garment changed) and,
// when a worn piece changed colour, an `equipmentUpdated` (the whole world
// redraws the character). Dyeing is dressing, not a world interaction, so
// a spectator may dye their clothes too.

import type { DyeItemRequest } from "@/SocketEvents/DyeItemRequest";
import { applyDye } from "@/Dyes/dyeing";
import isValidUuid from "@/isValidUuid";
import type { IDroppedItemSimulationOpts } from "./dropped-items";

/** Dye a garment; true when the dye was laid. */
export function resolveDyeItem(opts: IDroppedItemSimulationOpts, request: DyeItemRequest): boolean {
  const { state } = opts;
  if (request.type !== "dyeItem") {
    throw new TypeError("Invalid request instance for dyeing! type !== 'dyeItem'");
  }
  if (!isValidUuid(request.uid)) {
    throw new TypeError("Invalid user ID for dyeing!");
  }
  const inventory = state.player_inventories[request.uid];
  const equipment = state.player_equipment[request.uid];
  if (!inventory || !equipment) {
    return false;
  }
  const result = applyDye(inventory.slots, equipment, request.dye_slot, request.target);
  if (!result) {
    return false;
  }
  inventory.slots = result.slots;
  opts.log({ kind: "inventoryUpdated", uid: request.uid });
  if (request.target.kind === "equipment") {
    state.player_equipment[request.uid] = result.equipment;
    opts.log({ kind: "equipmentUpdated", uid: request.uid });
  }
  return true;
}

export default resolveDyeItem;
