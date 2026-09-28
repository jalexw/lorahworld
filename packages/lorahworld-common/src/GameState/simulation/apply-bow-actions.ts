// apply-bow-actions.ts
//
// Drawing and loosing a bow. The draw is timed by the server: the start
// records the tick on the player's state, the release measures how far
// the string came back from it (the archer's skills quicken the draw) and
// looses the shot `computeArrowShot` makes of it — one arrow, or a Volley's
// fan at full draw — spending an arrow from the inventory unless Fletcher's
// Thrift keeps it. Every arrow is an ordinary projectile with gravity: it
// flies, strikes and wounds like a spell's orb, trains its owner's archery
// when it wounds a mob, and the one that was actually spent can be picked
// back up where it lands if it misses.

import type { StartDrawingBowRequest } from "@/SocketEvents/StartDrawingBowRequest";
import type { ReleaseBowRequest } from "@/SocketEvents/ReleaseBowRequest";
import type { ServerProjectileState } from "@/Combat/ServerProjectileState";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import { removeFromInventorySlot } from "@/Inventory/inventory-slots";
import { aimDirection } from "@/Combat/combat-math";
import { secondsToTicks } from "@/Combat/combat-constants";
import type { BowDefinition } from "@/Archery/BowDefinition";
import { getBowForItemType } from "@/Archery/bow-items";
import { findAmmoSlot } from "@/Archery/ammo";
import {
  resolveArcheryModifiers,
  type IArcheryModifiers,
} from "@/Archery/archery-modifiers";
import {
  computeArrowShot,
  getBowDrawFraction,
  getBowDrawSeconds,
  getVolleyYawOffsets,
  type IArrowShot,
} from "@/Archery/bow-shot";
import {
  ARROW_HIT_RADIUS,
  ARROW_LIFETIME_SECONDS,
} from "@/Archery/archery-constants";
import isValidUuid from "@/isValidUuid";
import isPlayerAlive from "../isPlayerAlive";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import {
  clampAimPitch,
  getPlayerProjectileOrigin,
  sanitizeAimYaw,
} from "./player-projectile-origin";

/** A shot changes the inventory, so the release also needs its log. */
export interface IArcherySimulationOpts extends ICombatSimulationOpts {
  logInventory: (entry: TInventoryLogEntry) => void;
}

function validateRequestUid(uid: unknown, what: string): string {
  if (typeof uid !== "string" || !isValidUuid(uid)) {
    throw new TypeError(`Invalid user ID for ${what}!`);
  }
  return uid;
}

/**
 * Start drawing the bow in the named slot: recorded on the player's state
 * with the current tick. Ignored for dead players, a slot without a bow,
 * and an archer with nothing to shoot; a start while already drawing
 * begins the draw again.
 */
export function resolveStartDrawingBow(
  opts: Pick<ICombatSimulationOpts, "state">,
  request: StartDrawingBowRequest,
): void {
  if (request.type !== "startDrawingBow") {
    throw new TypeError(
      "Invalid request instance for drawing a bow! type !== 'startDrawingBow'",
    );
  }
  const uid: string = validateRequestUid(request.uid, "drawing a bow");
  const { state } = opts;
  if (!isPlayerAlive(state, uid)) {
    return;
  }
  const playerState = state.player_states[uid];
  const slots = state.player_inventories[uid]?.slots;
  if (!playerState || !slots) {
    return;
  }
  const held = slots[request.inventory_slot] ?? null;
  const bow: BowDefinition | null = held ? getBowForItemType(held.item_type_id) : null;
  if (!bow || findAmmoSlot(slots, bow.ammo_item_type_id) < 0) {
    return;
  }
  playerState.bow_draw = {
    bow_id: bow.bow_id,
    inventory_slot: request.inventory_slot,
    started_tick: state.server_tick,
  };
}

/**
 * Let go of the bow being drawn. The draw is cleared whatever happens; with
 * `fire`, a living archer still holding that bow looses the shot their draw
 * earned (nothing, for a draw too short). Every other case is ignored.
 */
export function resolveReleaseBow(
  opts: IArcherySimulationOpts,
  request: ReleaseBowRequest,
): void {
  if (request.type !== "releaseBow") {
    throw new TypeError(
      "Invalid request instance for releasing a bow! type !== 'releaseBow'",
    );
  }
  const uid: string = validateRequestUid(request.uid, "releasing a bow");
  const { state, config } = opts;
  const playerState = state.player_states[uid];
  const draw = playerState?.bow_draw;
  if (!playerState || !draw) {
    return;
  }
  delete playerState.bow_draw;
  if (!request.fire || !isPlayerAlive(state, uid)) {
    return;
  }
  const inventory = state.player_inventories[uid];
  const held = inventory?.slots[draw.inventory_slot] ?? null;
  const bow: BowDefinition | null = held ? getBowForItemType(held.item_type_id) : null;
  // Moved or swapped out of the slot mid-draw: nothing to loose
  if (!inventory || !bow || bow.bow_id !== draw.bow_id) {
    return;
  }
  const modifiers: IArcheryModifiers = resolveArcheryModifiers(
    state.player_skills[uid],
  );
  const drawTicks: number = secondsToTicks(
    getBowDrawSeconds(bow, modifiers),
    config.tickrate,
  );
  const shot: IArrowShot | null = computeArrowShot(
    bow,
    getBowDrawFraction(state.server_tick - draw.started_tick, drawTicks),
    modifiers,
  );
  const ammoSlot: number = findAmmoSlot(inventory.slots, bow.ammo_item_type_id);
  if (!shot || ammoSlot < 0) {
    return;
  }
  const random: () => number = opts.random ?? Math.random;
  const kept: boolean =
    modifiers.arrow_save_chance > 0 && random() < modifiers.arrow_save_chance;
  if (!kept) {
    inventory.slots = removeFromInventorySlot(inventory.slots, ammoSlot, 1).slots;
    opts.logInventory({ kind: "inventoryUpdated", uid });
  }
  looseArrows(opts, uid, request, bow, shot, kept);
}

function looseArrows(
  opts: ICombatSimulationOpts,
  uid: string,
  request: ReleaseBowRequest,
  bow: BowDefinition,
  shot: IArrowShot,
  kept: boolean,
): void {
  const { state, config } = opts;
  const server_tick: number = state.server_tick;
  const yaw: number = sanitizeAimYaw(request.yaw);
  const pitch: number = clampAimPitch(request.pitch);
  getVolleyYawOffsets(shot.arrow_count).forEach((yawOffset, index) => {
    const direction = aimDirection(yaw + yawOffset, pitch);
    const origin = getPlayerProjectileOrigin(state, uid, direction);
    if (!origin) {
      return;
    }
    const projectile: ServerProjectileState = {
      projectile_id: crypto.randomUUID(),
      projectile_type_id: "arrow",
      owner: { kind: "player", uid },
      position: origin,
      velocity: [
        direction[0] * shot.speed,
        direction[1] * shot.speed,
        direction[2] * shot.speed,
      ],
      impact: { kind: "damage", amount: shot.damage },
      hit_radius: ARROW_HIT_RADIUS,
      gravity: shot.gravity,
      skill_tree_id: "archery",
      // Only the arrow that was actually spent can be found again: a
      // volley's extras and a kept arrow were never taken from anyone
      ...(index === 0 && !kept ? { drop_item_type_id: bow.ammo_item_type_id } : {}),
      spawned_at_tick: server_tick,
      expires_at_tick:
        server_tick + secondsToTicks(ARROW_LIFETIME_SECONDS, config.tickrate),
    };
    state.projectiles[projectile.projectile_id] = projectile;
    opts.log({ kind: "projectileSpawned", projectile: { ...projectile } });
  });
}
