// apply-consume-item.ts
//
// Eating: the discrete `consumeInventoryItem` input takes one food item out
// of a slot and starts a health regeneration effect on the player, and the
// per-tick `regeneratePlayerHealth` step pays that effect out slowly. The
// same input drinks a potion (`apply-drink-potion.ts`) when the slot holds
// one. Like the other inventory actions, malformed requests throw (the
// socket layer already validated the wire schema) and ineffective ones — a
// dead eater, a slot holding no food, a player already at full health —
// are ignored, so a berry is never wasted on nothing.

import type { ConsumeInventoryItemRequest } from "@/SocketEvents/ConsumeInventoryItemRequest";
import type { ILorahworldServerGameState } from "../game-state-schema";
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import { removeFromInventorySlot } from "@/Inventory/inventory-slots";
import isValidUuid from "@/isValidUuid";
import isPlayerAlive from "../isPlayerAlive";
import { resolveBodyModifiers } from "@/PlayerStats/body-modifiers";
import type { IDroppedItemSimulationOpts } from "./dropped-items";
import { getPotionDefinition } from "@/Potions/potion-registry";
import { drinkPotionFromSlot } from "./apply-drink-potion";
import { healthRegenForFood, stackHealthRegen } from "./health-regen";

export { healthRegenForFood, stackHealthRegen };

export function resolveConsumeInventoryItem(
  opts: IDroppedItemSimulationOpts,
  request: ConsumeInventoryItemRequest,
): void {
  const { state, config } = opts;
  if (request.type !== "consumeInventoryItem") {
    throw new TypeError(
      "Invalid request instance for consuming an item! type !== 'consumeInventoryItem'",
    );
  }
  if (!isValidUuid(request.uid)) {
    throw new TypeError("Invalid user ID for consuming an item!");
  }
  const uid: string = request.uid;
  if (!isPlayerAlive(state, uid)) {
    return;
  }
  const playerState = state.player_states[uid];
  const inventory = state.player_inventories[uid];
  if (!playerState || !inventory) {
    return;
  }
  const item = inventory.slots[request.slot];
  if (!item) {
    return;
  }
  const use_action = getItemTypeDefinition(item.item_type_id).use_action;
  if (use_action?.kind === "drink") {
    drinkPotionFromSlot(opts, uid, request.slot, getPotionDefinition(use_action.potion_id));
    return;
  }
  if (!use_action || use_action.kind !== "consume") {
    return;
  }
  // Nothing to mend: keep the food for later rather than eating it for nothing
  if (playerState.health >= playerState.max_health) {
    return;
  }
  const { slots, removed } = removeFromInventorySlot(
    inventory.slots,
    request.slot,
    1,
  );
  if (!removed) {
    return;
  }
  inventory.slots = slots;
  opts.log({ kind: "inventoryUpdated", uid });
  // The stamina tree's Hearty Appetite makes every serving go further
  const { food_healing_multiplier } = resolveBodyModifiers(state.player_skills[uid]);
  playerState.health_regen = stackHealthRegen(
    playerState.health_regen,
    healthRegenForFood(
      {
        heal_amount: use_action.heal_amount * food_healing_multiplier,
        heal_duration_seconds: use_action.heal_duration_seconds,
      },
      config.tickrate,
    ),
  );
}

/**
 * Pay out every living player's active regeneration effect by one tick,
 * never past their maximum health. Healing that would overflow the maximum
 * is forfeited with the effect (rather than banked for the next wound), so
 * food heals the wounds it was eaten for. Dead players keep no effect: the
 * spawn creates a fresh player state.
 */
export function regeneratePlayerHealth(
  state: ILorahworldServerGameState,
  livingPlayers: readonly string[],
): void {
  for (const uid of livingPlayers) {
    const playerState = state.player_states[uid];
    const regen = playerState?.health_regen;
    if (!playerState || !regen) {
      continue;
    }
    const heal: number = Math.min(
      regen.per_tick,
      regen.remaining,
      Math.max(0, playerState.max_health - playerState.health),
    );
    playerState.health = Math.min(playerState.max_health, playerState.health + heal);
    regen.remaining -= heal;
    if (
      regen.remaining <= 1e-9 ||
      playerState.health >= playerState.max_health
    ) {
      delete playerState.health_regen;
    }
  }
}
