// Interest management for the post-tick broadcast: which players and mobs
// each player is sent (those in range of them), and what they must forget.

export { BroadcastInterest, type IAdvanceInterestOpts } from "./BroadcastInterest";
export {
  computeInterest,
  type IComputeInterestOpts,
  type IInterestUpdate,
  type IOutOfRange,
  type IViewerInterest,
  type TInterestState,
} from "./compute-interest";
export { INTEREST_EXIT_MARGIN_CHUNKS, chunkPairOf, isWithinInterest } from "./interest-geometry";
export { audienceFor } from "./audience";
