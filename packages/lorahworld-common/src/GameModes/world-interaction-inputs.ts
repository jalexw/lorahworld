// world-interaction-inputs.ts
//
// The player inputs that act on the world, which a player whose game mode
// does not interact (a spectator) never gets to make: the server drops them
// before the tick resolves them, and the client does not send them (talking
// to NPCs among them). Moving,
// sorting their own pockets, dressing, choosing a held slot, spending skill
// points and `/suicide` are left to everyone. A map editor does not
// interact either, but keeps the block edits — the map editor's own tools
// (see `GameModeDefinition.edits_map`).

import type { GameModeDefinition } from "./GameModeDefinition";

export const WORLD_INTERACTION_INPUT_TYPES = [
  "meleeAttack",
  "castSpell",
  "startDrawingBow",
  "releaseBow",
  "placeBlock",
  "startBreakingBlock",
  "tillSoil",
  "plantSeed",
  "harvestBlock",
  "chestTransfer",
  "dropInventoryItem",
  "consumeInventoryItem",
  "craftItem",
  "talkToNpc",
  "chooseDialogOption",
  "shearMob",
  "sleepInBed",
  "castFishingLine",
  "reelFishingLine",
] as const satisfies readonly string[];

export type TWorldInteractionInputType = (typeof WORLD_INTERACTION_INPUT_TYPES)[number];

/**
 * The world interactions a mode that edits the map keeps, interacting or
 * not: placing a block from the palette and breaking one.
 */
export const MAP_EDITOR_BLOCK_EDIT_INPUT_TYPES = [
  "placeBlock",
  "startBreakingBlock",
] as const satisfies readonly TWorldInteractionInputType[];

export function isWorldInteractionInputType(
  type: string,
): type is TWorldInteractionInputType {
  return (WORLD_INTERACTION_INPUT_TYPES as readonly string[]).includes(type);
}

/**
 * Whether a player in a game mode gets to make an input: anything that is
 * not a world interaction, every interaction for a mode that interacts,
 * and the block edits for one that edits the map.
 */
export function isInputAllowedInGameMode(
  type: string,
  mode: Pick<GameModeDefinition, "interacts" | "edits_map">,
): boolean {
  if (!isWorldInteractionInputType(type) || mode.interacts) {
    return true;
  }
  return mode.edits_map && (MAP_EDITOR_BLOCK_EDIT_INPUT_TYPES as readonly string[]).includes(type);
}
