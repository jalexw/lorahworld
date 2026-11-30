// fishing-lines.ts
//
// The game state's lines out (`state.fishing_lines`, uid → line): read,
// set and cleared here so a world with nobody fishing carries no record.

import type { FishingLineState } from "@/Fishing/FishingLineState";
import type { ILorahworldServerGameState } from "../../game-state-schema";

type TFishingState = Pick<ILorahworldServerGameState, "fishing_lines">;

export function getFishingLine(state: TFishingState, uid: string): FishingLineState | null {
  return state.fishing_lines?.[uid] ?? null;
}

export function setFishingLine(state: TFishingState, uid: string, line: FishingLineState): void {
  (state.fishing_lines ??= {})[uid] = line;
}

/** Forget a player's line; true when there was one. */
export function clearFishingLine(state: TFishingState, uid: string): boolean {
  if (!state.fishing_lines?.[uid]) {
    return false;
  }
  delete state.fishing_lines[uid];
  if (Object.keys(state.fishing_lines).length === 0) {
    delete state.fishing_lines;
  }
  return true;
}
