"use client";

// shear-controls.ts
//
// The right click's shearing half: with shears in hand and the crosshair on
// a woolly animal within reach (see shear-aim.ts), ask the server to shear
// it — the snip plays at once, the wool pops out when the server says, and
// the sheep is drawn shorn from its next `mobStateUpdated`.

import { SHEARING_REACH } from "@lorahworld/common/Combat";
import { computeAimSight, raycastAimSight } from "@/game/world/blocks/aimed-block-target";
import useMobsStore, { type MobsStoreItem } from "@/stores/useMobsStore";
import type GameServerConnection from "@/lib/GameServerConnection";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import { pickAimedShearableMob } from "./shear-aim";

/** The woolly animal the local player's crosshair rests on (within reach), or null. */
export function findAimedShearableMob(uid: string): MobsStoreItem | null {
  const mobs = Object.values(useMobsStore.getState().mobs);
  if (mobs.length === 0) {
    return null;
  }
  const sight = computeAimSight(uid);
  if (!sight) {
    return null;
  }
  const blocker = raycastAimSight(sight, SHEARING_REACH + 1);
  return pickAimedShearableMob({
    origin: sight.origin,
    direction: sight.direction,
    player: sight.player,
    mobs,
    blocked_at: blocker ? blocker.distance : null,
  });
}

/** Shear the aimed animal with the shears in `inventory_slot`; false (nothing sent) when none is aimed at. */
export function shearAimedMob(
  uid: string,
  connection: GameServerConnection | null,
  inventory_slot: number,
): boolean {
  const mob = findAimedShearableMob(uid);
  if (!mob) {
    return false;
  }
  playSoundEffect("shear_wool");
  connection?.shearMob({
    type: "shearMob",
    uid,
    mob_id: mob.mob_id,
    inventory_slot,
    timestamp: Date.now(),
  });
  return true;
}
