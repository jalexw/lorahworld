// dropped-items.ts
//
// Item stacks lying in the world: spawning them (a block's drops popping out
// of its cell, a player throwing an item away), their per-tick physics
// (gravity until they land on the ground sampler, then rest), pickup by
// nearby living players, and expiry. Everything writes into the inventory
// log so the post-tick broadcast can tell clients what moved.

import type { ILorahworldServerGameState } from "../game-state-schema";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import type { ILogger } from "@/ILogger";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import type { ServerDroppedItemState } from "@/Inventory/DroppedItem";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { TGroundHeightSampler } from "@/Terrain/TerrainGeometry";
import {
  BROKEN_BLOCK_DROP_PICKUP_DELAY_SECONDS,
  DEATH_DROP_PICKUP_DELAY_SECONDS,
  DROPPED_ITEM_GRAVITY,
  DROPPED_ITEM_GROUND_FRICTION_PER_SECOND,
  DROPPED_ITEM_LIFETIME_SECONDS,
  DROPPED_ITEM_PICKUP_CENTER_HEIGHT,
  DROPPED_ITEM_PICKUP_RADIUS,
  DROPPED_ITEM_REST_SPEED,
  THROWN_ITEM_PICKUP_DELAY_SECONDS,
} from "@/Inventory/DroppedItem";
import { createInventoryItem } from "@/Inventory/createInventoryItem";
import { addItemToInventory } from "@/Inventory/inventory-slots";
import {
  getInventoryItemAttributes,
  type InventoryItemAttributes,
} from "@/Inventory/item-attributes";
import { secondsToTicks } from "@/Combat/combat-constants";
import { groundSamplerForGameState } from "../ground-sampler";

/** What the dropped item steps operate on; mirrors ICombatSimulationOpts. */
export interface IDroppedItemSimulationOpts {
  /** Mutated in place. */
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  logger: ILogger;
  /** Players alive at the start of this step, snapshotted by the caller. */
  livingPlayers: readonly string[];
  /** Records an inventory / dropped item happening for this tick's broadcast. */
  log: (entry: TInventoryLogEntry) => void;
}

export interface ISpawnDroppedItemOpts {
  item_type_id: ItemTypeId;
  quantity: number;
  position: [number, number, number];
  velocity: [number, number, number];
  /**
   * "block" drops become collectable almost at once, and so does an arrow
   * left lying where it landed ("projectile"); "thrown" ones wait longest;
   * "death" drops (a killed player's pockets spilling out) and "loot" (a
   * slain mob's) wait a moment so they are seen leaving the body.
   */
  origin: "block" | "thrown" | "death" | "loot" | "projectile";
  /** The player who threw it (or died holding it), for player drops. */
  dropped_by_uid?: string;
  /**
   * The stack's dye and bound abilities, for a player's own stack thrown or
   * spilled — a picked-up staff keeps its spells.
   */
  attributes?: InventoryItemAttributes;
}

/** Put a new item stack into the world and log it for broadcast. */
export function spawnDroppedItem(
  opts: IDroppedItemSimulationOpts,
  spawn: ISpawnDroppedItemOpts,
): ServerDroppedItemState {
  const { state, config } = opts;
  const tick: number = state.server_tick;
  const tickrate: number = config.tickrate;
  const pickupDelaySeconds: number =
    spawn.origin === "thrown"
      ? THROWN_ITEM_PICKUP_DELAY_SECONDS
      : spawn.origin === "death" || spawn.origin === "loot"
        ? DEATH_DROP_PICKUP_DELAY_SECONDS
        : BROKEN_BLOCK_DROP_PICKUP_DELAY_SECONDS;
  const dropped: ServerDroppedItemState = {
    dropped_item_id: crypto.randomUUID(),
    item: {
      ...createInventoryItem(spawn.item_type_id, Date.now(), spawn.quantity),
      ...getInventoryItemAttributes(spawn.attributes ?? {}),
    },
    position: [spawn.position[0], spawn.position[1], spawn.position[2]],
    velocity: [spawn.velocity[0], spawn.velocity[1], spawn.velocity[2]],
    resting: false,
    dropped_at_tick: tick,
    pickup_ready_tick: tick + secondsToTicks(pickupDelaySeconds, tickrate),
    expires_at_tick:
      tick + secondsToTicks(DROPPED_ITEM_LIFETIME_SECONDS, tickrate),
    ...(spawn.dropped_by_uid !== undefined
      ? { dropped_by_uid: spawn.dropped_by_uid }
      : {}),
  };
  state.dropped_items[dropped.dropped_item_id] = dropped;
  opts.log({ kind: "droppedItemUpdated", dropped_item_id: dropped.dropped_item_id });
  return dropped;
}

/**
 * Advance every dropped item by one tick: falling ones accelerate under
 * gravity and land on the ground sampler (terrain + solid blocks — a drop
 * on top of a placed block stays on it, one whose floor is mined out falls
 * again); landed ones slide to a halt and rest. Only items that moved are
 * logged, so a field of resting drops costs no bandwidth. Expired drops are
 * removed.
 */
export function simulateDroppedItems(opts: IDroppedItemSimulationOpts): void {
  const { state, config } = opts;
  const ids: string[] = Object.keys(state.dropped_items);
  if (ids.length === 0) {
    return;
  }
  const dt: number = 1 / config.tickrate;
  const tick: number = state.server_tick;
  const sampleGround: TGroundHeightSampler = groundSamplerForGameState(
    state,
    config.chunk_size,
  );
  const friction: number = Math.pow(
    DROPPED_ITEM_GROUND_FRICTION_PER_SECOND,
    dt,
  );

  for (const id of ids) {
    const dropped = state.dropped_items[id];
    if (!dropped) {
      continue;
    }
    if (tick >= dropped.expires_at_tick) {
      delete state.dropped_items[id];
      opts.log({
        kind: "droppedItemRemoved",
        dropped_item_id: id,
        position: dropped.position,
        reason: "expired",
      });
      continue;
    }

    const [x, y, z] = dropped.position;
    const ground: number = sampleGround(x, z);
    if (dropped.resting) {
      // The floor moved (a block placed under it lifts it, one mined out
      // from under it lets it fall again)
      if (Math.abs(ground - y) <= 1e-6) {
        continue;
      }
      dropped.resting = false;
    }

    let [vx, vy, vz] = dropped.velocity;
    vy += DROPPED_ITEM_GRAVITY * dt;
    let nx: number = x + vx * dt;
    let ny: number = y + vy * dt;
    let nz: number = z + vz * dt;
    const groundAhead: number = sampleGround(nx, nz);
    if (ny <= groundAhead) {
      // Landed (or was pushed up): sit on the floor and bleed off speed
      ny = groundAhead;
      vy = 0;
      vx *= friction;
      vz *= friction;
      if (Math.hypot(vx, vz) < DROPPED_ITEM_REST_SPEED) {
        vx = 0;
        vz = 0;
        dropped.resting = true;
      }
    }
    dropped.position = [nx, ny, nz];
    dropped.velocity = [vx, vy, vz];
    opts.log({ kind: "droppedItemUpdated", dropped_item_id: id });
  }
}

/**
 * Hand collectable drops to the living players standing over them. Items
 * that only partly fit (a nearly full inventory) shrink by what was taken
 * and stay on the ground; a full inventory leaves the drop untouched.
 */
export function collectDroppedItems(opts: IDroppedItemSimulationOpts): void {
  const { state } = opts;
  const ids: string[] = Object.keys(state.dropped_items);
  if (ids.length === 0 || opts.livingPlayers.length === 0) {
    return;
  }
  const tick: number = state.server_tick;
  const radiusSq: number = DROPPED_ITEM_PICKUP_RADIUS * DROPPED_ITEM_PICKUP_RADIUS;

  for (const id of ids) {
    const dropped = state.dropped_items[id];
    if (!dropped || tick < dropped.pickup_ready_tick) {
      continue;
    }
    for (const uid of opts.livingPlayers) {
      const movement = state.player_positions[uid];
      const inventory = state.player_inventories[uid];
      if (!movement || !inventory) {
        continue;
      }
      const dx: number = dropped.position[0] - movement.position[0];
      const dy: number =
        dropped.position[1] -
        (movement.position[1] + DROPPED_ITEM_PICKUP_CENTER_HEIGHT);
      const dz: number = dropped.position[2] - movement.position[2];
      if (dx * dx + dy * dy + dz * dz > radiusSq) {
        continue;
      }
      const { slots, remaining, changed } = addItemToInventory(
        inventory.slots,
        dropped.item.item_type_id,
        dropped.item.quantity,
        dropped.item.created_at,
        dropped.item,
      );
      if (!changed) {
        continue; // this player's pockets are full; someone else may fit it
      }
      inventory.slots = slots;
      opts.log({ kind: "inventoryUpdated", uid });
      if (remaining > 0) {
        dropped.item = { ...dropped.item, quantity: remaining };
        opts.log({ kind: "droppedItemUpdated", dropped_item_id: id });
        continue;
      }
      delete state.dropped_items[id];
      opts.log({
        kind: "droppedItemRemoved",
        dropped_item_id: id,
        position: dropped.position,
        reason: "picked_up",
        picked_up_by_uid: uid,
      });
      break;
    }
  }
}
