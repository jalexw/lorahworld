// apply-admin-player-commands.ts
//
// Server-side resolution of the admin per-player commands (see
// ../admin-player-commands.ts). Each returns the one result its command
// produces instead of only logging, because the admin who sent it is waiting
// on an acknowledgement; the builder collects the results for the tick
// pipeline to hand back.

import type { ILorahworldServerGameState } from "../game-state-schema";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import { addItemToInventory } from "@/Inventory/inventory-slots";
import isValidUuid from "@/isValidUuid";
import isPlayerAlive from "../isPlayerAlive";
import type {
  IGiveItemCommand,
  IHealPlayerCommand,
  TAdminPlayerCommandResult,
} from "../admin-player-commands";

export interface IAdminPlayerCommandOpts {
  /** Mutated in place. */
  state: ILorahworldServerGameState;
  /** Records an inventory change for this tick's broadcast (giveItem). */
  log: (entry: TInventoryLogEntry) => void;
}

/**
 * Top a living player's health back up to their maximum. A dead player is
 * left to the respawn flow (which spawns them at full health anyway), and a
 * player who has joined but not spawned yet has no health bar to fill.
 */
export function resolveHealPlayer(
  { state }: IAdminPlayerCommandOpts,
  command: IHealPlayerCommand,
): TAdminPlayerCommandResult {
  if (command.type !== "healPlayer") {
    throw new TypeError(
      "Invalid command instance for heal! type !== 'healPlayer'",
    );
  }
  if (!isValidUuid(command.uid)) {
    throw new TypeError("Invalid user ID for heal!");
  }
  const { request_id, uid } = command;
  if (!state.users.includes(uid)) {
    return { request_id, ok: false, code: "not_in_world" };
  }
  const playerState = state.player_states[uid];
  if (!playerState || !state.player_positions[uid]) {
    return { request_id, ok: false, code: "not_spawned" };
  }
  if (!isPlayerAlive(state, uid)) {
    return {
      request_id,
      ok: false,
      code: playerState.health > 0 ? "not_spawned" : "dead",
    };
  }
  playerState.health = playerState.max_health;
  return {
    request_id,
    ok: true,
    type: "healPlayer",
    uid,
    health: playerState.health,
    max_health: playerState.max_health,
  };
}

/**
 * Put items into a player's inventory, Minecraft-style (existing stacks
 * topped up first). Works on dead players too — the inventory outlives a
 * death, only a leave drops it. Whatever does not fit is reported rather
 * than dropped on the ground, so an admin is never surprised by a pile at
 * the player's feet.
 */
export function resolveGiveItem(
  opts: IAdminPlayerCommandOpts,
  command: IGiveItemCommand,
): TAdminPlayerCommandResult {
  const { state } = opts;
  if (command.type !== "giveItem") {
    throw new TypeError(
      "Invalid command instance for give item! type !== 'giveItem'",
    );
  }
  if (!isValidUuid(command.uid)) {
    throw new TypeError("Invalid user ID for give item!");
  }
  if (!Number.isInteger(command.quantity) || command.quantity < 1) {
    throw new TypeError("Expected a give item quantity of at least one!");
  }
  const { request_id, uid } = command;
  const inventory = state.player_inventories[uid];
  if (!state.users.includes(uid) || !inventory) {
    return { request_id, ok: false, code: "not_in_world" };
  }
  const { slots, remaining, changed } = addItemToInventory(
    inventory.slots,
    command.item_type_id,
    command.quantity,
  );
  if (!changed) {
    return { request_id, ok: false, code: "inventory_full" };
  }
  inventory.slots = slots;
  opts.log({ kind: "inventoryUpdated", uid });
  return {
    request_id,
    ok: true,
    type: "giveItem",
    uid,
    item_type_id: command.item_type_id,
    given: command.quantity - remaining,
    remaining,
  };
}
