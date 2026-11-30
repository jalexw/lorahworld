// apply-reel-fishing-line.ts
//
// Reeling the line in (`reelFishingLine`): while a fish is biting, the
// angler lands it — the catch rolled from the water the float lies in
// (`rollFishingCatch`: its depth, its cold, the time of day, the angler's
// luck), put in their pockets (what does not fit drops at their feet) and
// earning the fishing tree its experience; reeled in a moment early, the
// line comes back empty. Either way the line is in. Ignored with no line
// out.

import type { ReelFishingLineRequest } from "@/SocketEvents/ReelFishingLineRequest";
import { addItemToInventory } from "@/Inventory/inventory-slots";
import {
  resolveFishingModifiers,
  rollFishingCatch,
  type IRolledFishingCatch,
} from "@/Fishing";
import isValidUuid from "@/isValidUuid";
import { worldCollisionForGameState } from "../../ground-sampler";
import { getPlayerSkillsForCombat } from "../combat-simulation-opts";
import { grantSkillExperience } from "../apply-skill-actions";
import { spawnDroppedItem } from "../dropped-items";
import { clearFishingLine, getFishingLine } from "./fishing-lines";
import { fishingWaterAt } from "./fishing-water-at";
import type { IFishingSimulationOpts } from "./fishing-simulation-opts";

/** Reel a player's line in; returns what was caught, or null. */
export function resolveReelFishingLine(
  opts: IFishingSimulationOpts,
  request: ReelFishingLineRequest,
): IRolledFishingCatch | null {
  if (request.type !== "reelFishingLine") {
    throw new TypeError("Invalid request instance for fishing! type !== 'reelFishingLine'");
  }
  if (!isValidUuid(request.uid)) {
    throw new TypeError("Invalid user ID for fishing!");
  }
  const { state, config } = opts;
  const uid: string = request.uid;
  const line = getFishingLine(state, uid);
  if (!line) {
    return null;
  }
  clearFishingLine(state, uid);
  const biting: boolean =
    line.bite_ends_tick !== undefined && state.server_tick < line.bite_ends_tick;
  const inventory = state.player_inventories[uid];
  const movement = state.player_positions[uid];
  if (!biting || !inventory || !movement) {
    opts.logFishing({ uid, reason: "reeled", line: null });
    return null;
  }
  const world = worldCollisionForGameState(state, config.chunk_size);
  const caught: IRolledFishingCatch = rollFishingCatch(
    fishingWaterAt(state, config.chunk_size, world, line.float_position),
    resolveFishingModifiers(getPlayerSkillsForCombat(state, uid)),
    opts.random ?? Math.random,
  );
  const stored = addItemToInventory(inventory.slots, caught.item_type_id, caught.quantity);
  if (stored.changed) {
    inventory.slots = stored.slots;
    opts.log({ kind: "inventoryUpdated", uid });
  }
  if (stored.remaining > 0) {
    // No room: it lands at the angler's feet
    spawnDroppedItem(opts, {
      item_type_id: caught.item_type_id,
      quantity: stored.remaining,
      position: [movement.position[0], movement.position[1] + 0.5, movement.position[2]],
      velocity: [0, 2, 0],
      origin: "loot",
    });
  }
  grantSkillExperience(
    { state, config, log: opts.logCombat },
    uid,
    "fishing",
    caught.experience,
  );
  opts.logFishing({
    uid,
    reason: "caught",
    line: null,
    catch: {
      catch_id: caught.catch_id,
      item_type_id: caught.item_type_id,
      quantity: caught.quantity,
    },
  });
  return caught;
}

export default resolveReelFishingLine;
