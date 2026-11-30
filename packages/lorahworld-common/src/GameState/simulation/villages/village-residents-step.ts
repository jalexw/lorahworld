// village-residents-step.ts
//
// The villagers in a world's state: every VILLAGE_RESIDENT_CHECK_INTERVAL_SECONDS
// the villages within VILLAGE_RESIDENT_RADIUS of any player have their
// people posted as NPCs (see @/Villages' `villageResidentNpcs`) — but only
// a village that was really built there: its centrepiece's blocks stand in
// the loaded world (a chunk not streamed yet, or a world generated before
// villages existed, shows none) — and the villages nobody is within
// VILLAGE_RESIDENT_DISMISS_RADIUS of any more (judged on the footprint kept
// with them, without looking the villages up again) are emptied, so the
// world's NPCs stay the few its players can see. Any change is logged for
// the broadcast (`npcsChanged`: every player hears the world's NPCs anew).

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import { secondsToTicks } from "@/Combat/combat-constants";
import { getWorldBlock } from "@/Blocks/WorldBlockData";
import { structureSiteKey } from "@/Structures";
import { villageCentrepieceCells, villageResidentNpcs } from "@/Villages/village-residents";
import type { TNpcLogEntry } from "../npcs/npc-log";
import { forgetNpcConversationsWith } from "../npcs/apply-npc-dialog";
import { distanceToVillage, listVillagesNear, type IWorldVillage } from "./world-villages";

/** How often the villages round the players are checked. */
export const VILLAGE_RESIDENT_CHECK_INTERVAL_SECONDS = 2 as const satisfies number;
/**
 * A village this close to a player (to its footprint) has its people out:
 * inside the chunks streamed round them, so its buildings stand before its
 * people do.
 */
export const VILLAGE_RESIDENT_RADIUS = 48 as const satisfies number;
/** ...and keeps them until nobody is this close any more. */
export const VILLAGE_RESIDENT_DISMISS_RADIUS = 80 as const satisfies number;

export interface IVillageResidentsOpts {
  /** Mutated in place. */
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  log: (entry: TNpcLogEntry) => void;
}

/** Whether the village's well or fountain stands in the loaded world. */
function isVillageBuilt(state: ILorahworldServerGameState, village: IWorldVillage): boolean {
  return villageCentrepieceCells(village.definition, village.plan.village).some(
    ({ cell, block_type }) => getWorldBlock(state.blocks, cell)?.block_type === block_type,
  );
}

function playerSpots(state: ILorahworldServerGameState): [number, number][] {
  return state.users.flatMap((uid) => {
    const position = state.player_positions[uid]?.position;
    return position ? [[position[0], position[2]] as [number, number]] : [];
  });
}

export function postVillageResidentsIfDue(opts: IVillageResidentsOpts): void {
  const { state, config } = opts;
  const interval: number = secondsToTicks(VILLAGE_RESIDENT_CHECK_INTERVAL_SECONDS, config.tickrate);
  if (typeof state.next_village_resident_check_tick === "number" && state.server_tick < state.next_village_resident_check_tick) {
    return;
  }
  state.next_village_resident_check_tick = state.server_tick + interval;
  const spots = playerSpots(state);
  const residents = (state.village_residents ??= {});
  let changed = false;
  // Send home the people of the villages nobody is near any more
  for (const [key, roused] of Object.entries(residents)) {
    if (spots.some(([x, z]) => distanceToVillage(roused.footprint, x, z) <= VILLAGE_RESIDENT_DISMISS_RADIUS)) {
      continue;
    }
    for (const npc_id of roused.npc_ids) {
      if (state.npcs?.[npc_id]) {
        delete state.npcs[npc_id];
        forgetNpcConversationsWith(state, npc_id);
        changed = true;
      }
    }
    delete residents[key];
  }
  // Bring out the people of the villages players are coming to
  for (const [x, z] of spots) {
    for (const village of listVillagesNear(state, config, x, z, VILLAGE_RESIDENT_RADIUS)) {
      const key = structureSiteKey(village.plan);
      if (residents[key] || !isVillageBuilt(state, village)) {
        continue;
      }
      const npcs = villageResidentNpcs(village.definition, village.plan.village);
      const posted = (state.npcs ??= {});
      for (const npc of npcs) {
        posted[npc.npc_id] = npc;
      }
      residents[key] = { npc_ids: npcs.map((npc) => npc.npc_id), footprint: { ...village.footprint } };
      changed = true;
    }
  }
  if (changed) {
    opts.log({ kind: "npcsChanged" });
  }
}
