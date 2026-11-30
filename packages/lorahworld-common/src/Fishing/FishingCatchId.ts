// FishingCatchId.ts
//
// Everything a line can bring up (see `catch-registry.ts`): the fish, the
// junk tangled on the hook and the treasure lying sunk on the bed. The
// order is the wiki's.

export const fishingCatchIds = [
  "perch",
  "trout",
  "bass",
  "salmon",
  "pufferfish",
  "moonfish",
  "golden_carp",
  "sodden_stick",
  "water_lily",
  "sunken_arrows",
  "lost_flask",
  "healing_draught",
  "water_breathing_draught",
] as const satisfies readonly string[];

export type FishingCatchId = (typeof fishingCatchIds)[number];

export function isFishingCatchId(value: unknown): value is FishingCatchId {
  return typeof value === "string" && (fishingCatchIds as readonly string[]).includes(value);
}
