// apply-item-abilities.ts
//
// The inventory menu's abilities panel: `setItemAbility` binds one of the
// player's learned ability skills to a weapon in their inventory, or clears
// one of its ability slots. The rules are `@/ItemAbilities`' pure
// `setItemAbility`; this reads and writes the player's inventory and logs
// `inventoryUpdated` so they are sent the weapon as it now is. Like the
// other menu actions it works for the dead too.

import type { SetItemAbilityRequest } from "@/SocketEvents/SetItemAbilityRequest";
import { setItemAbility } from "@/ItemAbilities/item-ability-binding";
import { isValidInventorySlotIndex } from "@/Inventory/InventoryCapacity";
import { isSkillId } from "@/SkillTrees/SkillId";
import isValidUuid from "@/isValidUuid";
import { getPlayerSkillsForCombat } from "./combat-simulation-opts";
import type { IDroppedItemSimulationOpts } from "./dropped-items";

export function resolveSetItemAbility(
  opts: IDroppedItemSimulationOpts,
  request: SetItemAbilityRequest,
): void {
  if (request.type !== "setItemAbility") {
    throw new TypeError(
      "Invalid request instance for setting an item ability! type !== 'setItemAbility'",
    );
  }
  const uid: string = request.uid;
  if (!isValidUuid(uid)) {
    throw new TypeError("Invalid user ID for setting an item ability!");
  }
  if (request.skill_id !== null && !isSkillId(request.skill_id)) {
    throw new TypeError(`Unknown skill to bind: '${String(request.skill_id)}'`);
  }
  if (!isValidInventorySlotIndex(request.inventory_slot)) {
    throw new TypeError("Invalid inventory slot for setting an item ability!");
  }
  const { state } = opts;
  const inventory = state.player_inventories[uid];
  const item = inventory?.slots[request.inventory_slot] ?? null;
  if (!inventory || !item) {
    return;
  }
  const next = setItemAbility(
    item,
    request.ability_slot,
    request.skill_id,
    getPlayerSkillsForCombat(state, uid),
  );
  if (!next) {
    return;
  }
  const slots = [...inventory.slots];
  slots[request.inventory_slot] = next;
  inventory.slots = slots;
  opts.log({ kind: "inventoryUpdated", uid });
}
