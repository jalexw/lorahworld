// advance-fishing-lines.ts
//
// Once a tick, every line out: dropped when its angler is gone, dead,
// swimming, no longer interacting with the world (a spectator) or no
// longer holding the rod it was cast with (a line goes with the rod), and
// snapped once they are FISHING_LINE_MAX_LENGTH from the float; otherwise
// a fish bites when its time comes (the float pulled under for the bite's
// window) and gets away when the window passes unreeled, the next bite
// rolled for later.

import {
  FISHING_LINE_MAX_LENGTH,
  getFishBiteWindowSeconds,
  resolveFishingModifiers,
  rollFishBiteWaitSeconds,
  snapshotFishingLine,
} from "@/Fishing";
import isPlayerAlive from "../../isPlayerAlive";
import { getPlayerGameModeDefinition } from "../apply-admin-set-game-mode";
import { getPlayerSkillsForCombat } from "../combat-simulation-opts";
import { clearFishingLine } from "./fishing-lines";
import { isHoldingFishingRod } from "./apply-cast-fishing-line";
import { isWorldRaining } from "./fishing-water-at";
import type { IFishingSimulationOpts } from "./fishing-simulation-opts";

export function advanceFishingLines(opts: IFishingSimulationOpts): void {
  const { state, config } = opts;
  if (!state.fishing_lines) {
    return;
  }
  const tick: number = state.server_tick;
  const random: () => number = opts.random ?? Math.random;
  for (const [uid, line] of Object.entries(state.fishing_lines)) {
    const movement = state.player_positions[uid];
    if (!state.users.includes(uid)) {
      clearFishingLine(state, uid);
      continue;
    }
    const held_slot: number | undefined = state.player_held_items?.[uid]?.hotbar_slot;
    if (
      !isPlayerAlive(state, uid) ||
      !movement ||
      movement.swimming ||
      !getPlayerGameModeDefinition(state, uid).interacts ||
      (held_slot !== undefined && held_slot !== line.inventory_slot) ||
      !isHoldingFishingRod(state.player_inventories[uid]?.slots, line.inventory_slot)
    ) {
      clearFishingLine(state, uid);
      opts.logFishing({ uid, reason: "dropped", line: null });
      continue;
    }
    const [x, , z] = movement.position;
    if (Math.hypot(line.float_position[0] - x, line.float_position[2] - z) > FISHING_LINE_MAX_LENGTH) {
      clearFishingLine(state, uid);
      opts.logFishing({ uid, reason: "snapped", line: null });
      continue;
    }
    if (line.bite_ends_tick !== undefined) {
      if (tick >= line.bite_ends_tick) {
        // Too slow: the fish lets go, and another bites later
        const wait: number = rollFishBiteWaitSeconds(
          { rebite: true, raining: isWorldRaining(state) },
          resolveFishingModifiers(getPlayerSkillsForCombat(state, uid)),
          random,
        );
        delete line.bite_ends_tick;
        line.bite_tick = tick + Math.max(1, Math.ceil(wait * config.tickrate));
        opts.logFishing({ uid, reason: "escaped", line: snapshotFishingLine(line) });
      }
      continue;
    }
    if (tick >= line.bite_tick && tick >= line.lands_tick) {
      const window: number = getFishBiteWindowSeconds(
        resolveFishingModifiers(getPlayerSkillsForCombat(state, uid)),
      );
      line.bite_ends_tick = tick + Math.max(1, Math.ceil(window * config.tickrate));
      opts.logFishing({ uid, reason: "bite", line: snapshotFishingLine(line) });
    }
  }
}

export default advanceFishingLines;
