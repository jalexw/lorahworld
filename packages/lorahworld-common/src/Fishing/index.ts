// Fishing (`@lorahworld/common/Fishing`): casting a line into open water
// with a fishing rod, waiting for a bite, and reeling in what bites — fish
// that differ with the water (deep or shallow, cold or mild, by night),
// junk and sunken treasure. The server keeps every line out
// (`@/GameState/simulation/fishing`); this module is the rules and the
// registry it reads.
//
// How it plays: right click open water within FISHING_CAST_REACH with a
// rod to cast (`checkFishingCast`); the float lands and a fish bites after
// a wait (`rollFishBiteWaitSeconds` — sooner in the rain and for a patient
// angler); while it bites (`getFishBiteWindowSeconds`) a right click reels
// it in (`rollFishingCatch`, into the angler's pockets) — a moment too late
// and it gets away, and another bites later; reeling in early brings up
// nothing. Putting the rod away, swimming or walking FISHING_LINE_MAX_LENGTH
// from the float loses the line. Every catch trains the fishing tree.

export * from "./fishing-constants";
export * from "./fishing-water";
export * from "./FishingCatchId";
export type {
  FishingCatchKind,
  IFishingCatchDefinition,
  IFishingHabitat,
} from "./FishingCatchDefinition";
export {
  FISHING_CATCHES,
  getFishingCatchDefinition,
  listFishingCatches,
  listFishingCatchesOf,
} from "./catch-registry";
export * from "./fishing-modifiers";
export * from "./roll-catch";
export * from "./fishing-bite";
export * from "./fishing-cast";
export * from "./water-surface-raycast";
export * from "./FishingLineState";
