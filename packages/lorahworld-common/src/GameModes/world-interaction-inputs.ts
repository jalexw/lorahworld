// world-interaction-inputs.ts
//
// The player inputs that act on the world, which a player whose game mode
// does not interact (a spectator) never gets to make: the server drops them
// before the tick resolves them, and the client does not send them. Moving,
// sorting their own pockets, dressing, choosing a held slot, spending skill
// points and `/suicide` are left to everyone.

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
] as const satisfies readonly string[];

export type TWorldInteractionInputType = (typeof WORLD_INTERACTION_INPUT_TYPES)[number];

export function isWorldInteractionInputType(
  type: string,
): type is TWorldInteractionInputType {
  return (WORLD_INTERACTION_INPUT_TYPES as readonly string[]).includes(type);
}
