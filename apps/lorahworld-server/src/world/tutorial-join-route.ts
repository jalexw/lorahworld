// tutorial-join-route.ts
//
// Where a joining character goes, as far as the tutorial is concerned —
// pure, so every case is unit tested:
//
// - A character done with the tutorial (completed or skipped) joins as
//   always: the default world, or wherever a pending swap is taking them.
//   The tutorial world is never their destination again.
// - A pending character with a swap waiting leaves the tutorial behind
//   for that destination: 'completed' when the swap is the tutorial's rift
//   out, 'skipped' when it is anything else (an admin's /world).
// - Any other pending character goes into the tutorial world while the
//   server's TUTORIAL_WORLD setting is enabled — their first time, or back
//   to where they left off — and otherwise skips it for the default world.
//
// Leaving the tutorial behind ('finish') is for good, and wipes what the
// character carried: they set out into the world afresh.

import type {
  CharacterTutorialOutcome,
  CharacterTutorialStatus,
} from "@lorahworld/common/Tutorial";

/** The tutorial as the world manager runs it. */
export interface ITutorialJoinPolicy {
  /** The tutorial world's id. */
  world_id: string;
  /** Whether pending characters are sent into it (TUTORIAL_WORLD). */
  enabled: boolean;
}

export type TTutorialJoinRoute =
  /** Into the tutorial world. */
  | { kind: "tutorial" }
  /**
   * Wherever the join would go without the tutorial; `finish` set when the
   * character leaves the tutorial behind on the way (their state wiped).
   */
  | { kind: "world"; finish?: CharacterTutorialOutcome };

export function resolveTutorialJoinRoute(opts: {
  /** The character's tutorial status; null when there is no tutorial to speak of. */
  status: CharacterTutorialStatus | null;
  policy: ITutorialJoinPolicy | null;
  /** The swap waiting for this join, if any. */
  pending_swap: { completes_tutorial?: boolean } | null;
}): TTutorialJoinRoute {
  const { status, policy, pending_swap } = opts;
  if (!policy || status === null || status !== "pending") {
    return { kind: "world" };
  }
  if (pending_swap) {
    return { kind: "world", finish: pending_swap.completes_tutorial ? "completed" : "skipped" };
  }
  if (policy.enabled) {
    return { kind: "tutorial" };
  }
  return { kind: "world", finish: "skipped" };
}
