// map-editor-reach.ts
//
// How far a map editor reaches: much further than a player's arm
// (`BLOCK_INTERACTION_REACH`), so a whole house can be built — or a castle
// set down — from where they hover. The server holds every map editor
// tool to it; the client's crosshair targeting reads the same number.

import { BLOCK_INTERACTION_REACH } from "@/Blocks/Block";
import type { GameModeDefinition } from "@/GameModes/GameModeDefinition";

export const MAP_EDITOR_REACH = 32 as const satisfies number;

/** How far a player in a game mode reaches to place and break blocks. */
export function blockEditReachForGameMode(mode: Pick<GameModeDefinition, "edits_map">): number {
  return mode.edits_map ? MAP_EDITOR_REACH : BLOCK_INTERACTION_REACH;
}

/** Whether a point is within the map editor's reach of a position. */
export function isWithinMapEditorReach(
  position: readonly [number, number, number],
  point: readonly [number, number, number],
): boolean {
  return (
    Math.hypot(position[0] - point[0], position[1] - point[1], position[2] - point[2]) <=
    MAP_EDITOR_REACH
  );
}
