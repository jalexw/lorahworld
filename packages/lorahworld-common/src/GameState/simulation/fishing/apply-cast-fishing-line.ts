// apply-cast-fishing-line.ts
//
// Casting a line (`castFishingLine`, see `@/Fishing`): with a fishing rod
// in the named hotbar slot, a living angler who is not swimming casts at
// the aimed point — open water within reach, deep enough, nothing in the
// line's way (`checkFishingCast`). The float flies out, lands, and the
// first bite is rolled for some seconds after (sooner in the rain and for
// a patient angler); a line already out is replaced. A malformed request
// throws (the socket layer already validated the wire schema); a cast
// that cannot be made is ignored.

import type { CastFishingLineRequest } from "@/SocketEvents/CastFishingLineRequest";
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import { getCharacterStandingHeight } from "@/player/character-metrics";
import {
  FISHING_ROD_TIP_HEIGHT_FRACTION,
  checkFishingCast,
  fishingCastFlightSeconds,
  resolveFishingModifiers,
  rollFishBiteWaitSeconds,
  snapshotFishingLine,
  type FishingLineState,
} from "@/Fishing";
import isValidUuid from "@/isValidUuid";
import isPlayerAlive from "../../isPlayerAlive";
import { worldCollisionForGameState } from "../../ground-sampler";
import { getPlayerSkillsForCombat } from "../combat-simulation-opts";
import { setFishingLine } from "./fishing-lines";
import { isWorldRaining } from "./fishing-water-at";
import type { IFishingSimulationOpts } from "./fishing-simulation-opts";

/** Whether the item in a player's hotbar slot is a fishing rod. */
export function isHoldingFishingRod(
  slots: readonly ({ item_type_id: Parameters<typeof getItemTypeDefinition>[0] } | null)[] | undefined,
  inventory_slot: number,
): boolean {
  const item = slots?.[inventory_slot] ?? null;
  return !!item && getItemTypeDefinition(item.item_type_id).use_action?.kind === "fish";
}

/** Cast the line a request asks for; returns the line out, or null when nothing was cast. */
export function resolveCastFishingLine(
  opts: IFishingSimulationOpts,
  request: CastFishingLineRequest,
): FishingLineState | null {
  if (request.type !== "castFishingLine") {
    throw new TypeError("Invalid request instance for fishing! type !== 'castFishingLine'");
  }
  if (!isValidUuid(request.uid)) {
    throw new TypeError("Invalid user ID for fishing!");
  }
  const { state, config } = opts;
  const uid: string = request.uid;
  const movement = state.player_positions[uid];
  if (!isPlayerAlive(state, uid) || !movement || movement.swimming) {
    return null;
  }
  if (!isHoldingFishingRod(state.player_inventories[uid]?.slots, request.inventory_slot)) {
    return null;
  }
  const world = worldCollisionForGameState(state, config.chunk_size);
  const [x, y, z] = movement.position;
  const rod_tip: [number, number, number] = [
    x,
    y + FISHING_ROD_TIP_HEIGHT_FRACTION * getCharacterStandingHeight(state.player_appearances[uid]),
    z,
  ];
  const check = checkFishingCast(world, movement.position, rod_tip, request.target[0], request.target[2]);
  if (!check.ok) {
    return null;
  }
  const random: () => number = opts.random ?? Math.random;
  const tick: number = state.server_tick;
  const lands_tick: number =
    tick + Math.max(1, Math.ceil(fishingCastFlightSeconds(rod_tip, check.float_position) * config.tickrate));
  const wait: number = rollFishBiteWaitSeconds(
    { rebite: false, raining: isWorldRaining(state) },
    resolveFishingModifiers(getPlayerSkillsForCombat(state, uid)),
    random,
  );
  const line: FishingLineState = {
    inventory_slot: request.inventory_slot,
    cast_from: rod_tip,
    float_position: check.float_position,
    cast_tick: tick,
    lands_tick,
    bite_tick: lands_tick + Math.max(1, Math.ceil(wait * config.tickrate)),
  };
  setFishingLine(state, uid, line);
  opts.logFishing({ uid, reason: "cast", line: snapshotFishingLine(line) });
  return line;
}

export default resolveCastFishingLine;
