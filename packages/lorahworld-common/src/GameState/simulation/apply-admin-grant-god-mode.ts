// apply-admin-grant-god-mode.ts
//
// The admin `/god` command (see ../admin-player-commands.ts): every skill
// tree maxed out with every skill learned, and one of each ability weapon —
// the staves and the iron sword — put in the inventory with its tree's
// abilities bound, hotbar slots first. The player hears it like any other
// progress (`skillsUpdated`, `inventoryUpdated`).

import { addItemToInventory, type InventorySlots } from "@/Inventory/inventory-slots";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import { createAbilityWeaponKit } from "@/ItemAbilities/ability-weapon-kit";
import { maxAllSkillTrees } from "@/SkillTrees/max-skill-trees";
import { skillTreeIds } from "@/SkillTrees/SkillTreeId";
import isValidUuid from "@/isValidUuid";
import type {
  IGrantedAbilityWeapon,
  IGrantGodModeCommand,
  TAdminPlayerCommandResult,
} from "../admin-player-commands";
import type { ISkillSimulationOpts } from "./apply-skill-actions";
import { refreshPlayerMaxHealth } from "./player-vitals";

export interface IGrantGodModeOpts extends ISkillSimulationOpts {
  /** Records the inventory change for this tick's broadcast. */
  logInventory: (entry: TInventoryLogEntry) => void;
}

/** The first slot that differs: where a single added item landed. */
function findChangedSlot(before: InventorySlots, after: InventorySlots): number {
  return after.findIndex((item, index) => item !== before[index]);
}

/**
 * Max the player's trees and arm them. Works on dead and not-yet-spawned
 * players too — skills and the inventory are the character's, not their
 * body's. Weapons that do not fit are reported, never dropped.
 */
export function resolveGrantGodMode(
  opts: IGrantGodModeOpts,
  command: IGrantGodModeCommand,
): TAdminPlayerCommandResult {
  if (command.type !== "grantGodMode") {
    throw new TypeError(
      "Invalid command instance for god mode! type !== 'grantGodMode'",
    );
  }
  if (!isValidUuid(command.uid)) {
    throw new TypeError("Invalid user ID for god mode!");
  }
  const { state } = opts;
  const { request_id, uid } = command;
  const inventory = state.player_inventories[uid];
  if (!state.users.includes(uid) || !inventory) {
    return { request_id, ok: false, code: "not_in_world" };
  }

  state.player_skills[uid] = maxAllSkillTrees(state.player_skills[uid]);
  refreshPlayerMaxHealth(state, opts.config, uid);
  opts.log({ kind: "skillsUpdated", uid });

  const weapons: IGrantedAbilityWeapon[] = [];
  const not_given: ItemTypeId[] = [];
  for (const { item_type_id, abilities } of createAbilityWeaponKit()) {
    const before: InventorySlots = inventory.slots;
    const added = addItemToInventory(before, item_type_id, 1, Date.now(), {
      abilities: [...abilities],
    });
    if (!added.changed) {
      not_given.push(item_type_id);
      continue;
    }
    inventory.slots = added.slots;
    weapons.push({
      item_type_id,
      inventory_slot: findChangedSlot(before, added.slots),
      abilities: [...abilities],
    });
  }
  if (weapons.length > 0) {
    opts.logInventory({ kind: "inventoryUpdated", uid });
  }

  return {
    request_id,
    ok: true,
    type: "grantGodMode",
    uid,
    skill_trees: [...skillTreeIds],
    weapons,
    not_given,
  };
}
