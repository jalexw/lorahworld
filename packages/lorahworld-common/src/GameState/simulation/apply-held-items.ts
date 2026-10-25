// apply-held-items.ts
//
// What each player holds in their hand, for everyone to see (see
// `held-item-state.ts`). A joining player starts holding their first hotbar
// slot and is caught up on what everyone else holds; `selectHeldItem` moves
// their hand to another slot; and once a tick the hands are re-read from
// the inventories, so a held stack used up, thrown away, swapped or picked
// up into the held slot changes what the world sees too. Each change logs
// a `heldItemUpdated`, which the post-tick broadcast turns into one
// `playerHeldItemUpdated` per player and audience. Pure over the state.

import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import type { SelectHeldItemRequest } from "@/SocketEvents/SelectHeldItemRequest";
import type { ILorahworldServerGameState } from "../game-state-schema";
import type { HeldItemState } from "../held-item-state";

export interface IHeldItemsOpts {
  /** Mutated in place. */
  state: ILorahworldServerGameState;
  log: (entry: TInventoryLogEntry) => void;
}

/** The hotbar slot a player holds until they say otherwise. */
export const DEFAULT_HELD_HOTBAR_SLOT = 0 as const satisfies number;

/** What a player's inventory has in one of its slots (null when empty or unknown). */
export function itemTypeInSlot(
  state: ILorahworldServerGameState,
  uid: string,
  slot: number,
): ItemTypeId | null {
  return state.player_inventories[uid]?.slots[slot]?.item_type_id ?? null;
}

function heldItems(state: ILorahworldServerGameState): Record<string, HeldItemState> {
  state.player_held_items ??= {};
  return state.player_held_items;
}

/** Re-read what a player holds; log it when it changed. Returns whether it did. */
export function refreshPlayerHeldItem(opts: IHeldItemsOpts, uid: string): boolean {
  const held: HeldItemState | undefined = opts.state.player_held_items?.[uid];
  if (!held) {
    return false;
  }
  const now: ItemTypeId | null = itemTypeInSlot(opts.state, uid, held.hotbar_slot);
  if (now === held.item_type_id) {
    return false;
  }
  held.item_type_id = now;
  opts.log({ kind: "heldItemUpdated", uid });
  return true;
}

/** Re-read every player's hand (once a tick, after everything that moves items). */
export function refreshHeldItems(opts: IHeldItemsOpts): void {
  const held = opts.state.player_held_items;
  if (!held) {
    return;
  }
  for (const uid of Object.keys(held)) {
    refreshPlayerHeldItem(opts, uid);
  }
}

/**
 * A player joined (their inventory already restored): they hold their first
 * hotbar slot, the world is told if that holds anything, and they are told
 * what everyone already there holds.
 */
export function startHeldItem(opts: IHeldItemsOpts, uid: string, others: readonly string[]): void {
  const item_type_id: ItemTypeId | null = itemTypeInSlot(opts.state, uid, DEFAULT_HELD_HOTBAR_SLOT);
  const held = heldItems(opts.state);
  held[uid] = { hotbar_slot: DEFAULT_HELD_HOTBAR_SLOT, item_type_id };
  if (item_type_id !== null) {
    opts.log({ kind: "heldItemUpdated", uid });
  }
  for (const other of others) {
    if (other !== uid && (held[other]?.item_type_id ?? null) !== null) {
      opts.log({ kind: "heldItemUpdated", uid: other, to_uid: uid });
    }
  }
}

/** A player left: forget their hand. */
export function forgetHeldItem(state: ILorahworldServerGameState, uid: string): void {
  if (state.player_held_items) {
    delete state.player_held_items[uid];
  }
}

/** The player holds another hotbar slot. Ignored for players not in the world. */
export function resolveSelectHeldItem(opts: IHeldItemsOpts, request: SelectHeldItemRequest): void {
  const { state } = opts;
  if (!state.player_inventories[request.uid]) {
    return;
  }
  const held = heldItems(state);
  const current: HeldItemState = held[request.uid] ?? {
    hotbar_slot: DEFAULT_HELD_HOTBAR_SLOT,
    item_type_id: null,
  };
  current.hotbar_slot = request.hotbar_slot;
  held[request.uid] = current;
  refreshPlayerHeldItem(opts, request.uid);
}
