// apply-shear-mob.ts
//
// Shearing a woolly animal (`shearMob`, see `@/Combat/mob-fleece`): with
// shears in the named hotbar slot and the animal within reach, its fleece
// comes away — its type's `shear_quantity` of wool popping out of its
// side towards the shearer, like loot — and it stays shorn, unbothered,
// until its fleece has grown back. A malformed request throws (the socket
// layer already validated the wire schema); an ineffective one — a dead or
// unspawned shearer, anything but shears in the slot, a mob gone, with no
// fleece or already shorn, or out of reach — is ignored.

import type { ShearMobRequest } from "@/SocketEvents/ShearMobRequest";
import { getMobTypeDefinition } from "@/Combat/MobType";
import {
  fleeceRegrownTick,
  isMobShorn,
  isWithinShearingReach,
} from "@/Combat/mob-fleece";
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import type { TDropRoll } from "@/Inventory/item-drops";
import { DEATH_DROP_POP_SPEED, DEATH_DROP_SCATTER_SPEED } from "@/Inventory/DroppedItem";
import isPlayerAlive from "../isPlayerAlive";
import { spawnDroppedItem, type IDroppedItemSimulationOpts } from "./dropped-items";

export interface IShearMobOpts extends IDroppedItemSimulationOpts {
  /** Randomness for the yield and the scatter; injectable so tests are exact. */
  roll?: TDropRoll;
}

/** An integer in `[min, max]` from a roll in [0, 1). */
function rollQuantity(range: readonly [number, number], roll: TDropRoll): number {
  const [min, max] = range;
  return Math.min(max, min + Math.floor(roll() * (max - min + 1)));
}

/**
 * Shear the mob a request names. Returns the wool's dropped item id, or
 * null when nothing was sheared.
 */
export function resolveShearMob(opts: IShearMobOpts, request: ShearMobRequest): string | null {
  if (request.type !== "shearMob") {
    throw new TypeError("Invalid request instance for shearing! type !== 'shearMob'");
  }
  const { state, config } = opts;
  const roll: TDropRoll = opts.roll ?? Math.random;
  const { uid } = request;
  if (!isPlayerAlive(state, uid)) {
    return null;
  }
  const player = state.player_positions[uid];
  const held = state.player_inventories[uid]?.slots[request.inventory_slot] ?? null;
  if (!player || !held || getItemTypeDefinition(held.item_type_id).use_action?.kind !== "shear") {
    return null;
  }
  const mob = state.mobs[request.mob_id];
  if (!mob || mob.health <= 0) {
    return null;
  }
  const definition = getMobTypeDefinition(mob.mob_type_id);
  const fleece = definition.fleece;
  if (!fleece || isMobShorn(mob, state.server_tick)) {
    return null;
  }
  if (!isWithinShearingReach(player.position, mob.position)) {
    return null;
  }
  // The fleece comes away towards whoever sheared it, with a little scatter
  const [mx, my, mz] = mob.position;
  const towards: number = Math.atan2(player.position[2] - mz, player.position[0] - mx);
  const angle: number = towards + (roll() - 0.5) * (Math.PI / 2);
  const dropped = spawnDroppedItem(opts, {
    item_type_id: fleece.item_type_id,
    quantity: rollQuantity(fleece.shear_quantity, roll),
    position: [mx, my + definition.hitbox_center_height, mz],
    velocity: [
      Math.cos(angle) * DEATH_DROP_SCATTER_SPEED,
      DEATH_DROP_POP_SPEED,
      Math.sin(angle) * DEATH_DROP_SCATTER_SPEED,
    ],
    origin: "loot",
  });
  mob.shorn_until_tick = fleeceRegrownTick(fleece, state.server_tick, config.tickrate);
  return dropped.dropped_item_id;
}

export default resolveShearMob;
