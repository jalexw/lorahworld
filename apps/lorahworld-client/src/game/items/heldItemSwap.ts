import type { ItemTypeId } from "@lorahworld/common/Inventory";

/**
 * The "pocket swap" played whenever the item in the character's hand changes
 * (equipping another hotbar slot, or the character editor's held item
 * selector): the item in hand shrinks and slides down into the character's
 * pocket, and once it is gone the newly equipped item grows back up out of
 * the pocket into the hand. Each half is one phase of a single timeline —
 * the *stow* up to {@link HELD_ITEM_SWAP_HANDOFF}, the *draw* after it — and
 * the model being rendered switches at the handoff, when the item is scaled
 * down to nothing and the change cannot be seen.
 *
 * Kept free of three.js and React so the timeline (including how a swap that
 * interrupts another picks up without the item popping) can be unit tested:
 * `useHeldItemSwapAnimation` reads the clock each frame and applies whatever
 * this returns, in both the third-person hand and the first-person view
 * model.
 */

/** How long a full swap — stowing the old item, then drawing the new — takes. */
export const HELD_ITEM_SWAP_DURATION_MS = 420;

/**
 * Progress at which the stowed item is gone and the incoming item takes over:
 * the midpoint, so the stow and the draw are mirror images of each other.
 */
export const HELD_ITEM_SWAP_HANDOFF = 0.5;

/**
 * How far the item slides down toward the pocket at the handoff, in the
 * hand's local units (rig units in third person, camera-local units in first
 * person — the two hands are drawn at about the same size).
 */
export const HELD_ITEM_SWAP_POCKET_DROP = 0.14;

/**
 * How far the item tips over as it is tucked into the pocket, in radians.
 * Applied on top of the item's carry tilt, in the tilt's own direction.
 */
export const HELD_ITEM_SWAP_TUCK_RADIANS = 0.6;

export interface HeldItemSwap {
  /** The item stowed during the first half; null when the hand was empty. */
  outgoing: ItemTypeId | null;
  /** The item drawn during the second half; null when the hand ends up empty. */
  incoming: ItemTypeId | null;
  /**
   * performance.now() at which this swap reads progress 0. A swap that skips
   * its stow (nothing in hand) or resumes an interrupted one starts in the
   * past, so its progress is already partway along.
   */
  startedAtMs: number;
}

export interface HeldItemSwapPose {
  /** Uniform scale of the item: 1 in hand, 0 at the handoff. */
  scale: number;
  /** How far the item has slid toward the pocket (0 in hand, positive = down). */
  pocketDrop: number;
  /** How far the item has tipped into the pocket, in radians. */
  tuckRadians: number;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Overall progress of a swap at `nowMs`: 0 at its start, 1 once finished. */
export function getHeldItemSwapProgress(
  swap: HeldItemSwap,
  nowMs: number,
): number {
  return clamp01((nowMs - swap.startedAtMs) / HELD_ITEM_SWAP_DURATION_MS);
}

/**
 * The performance.now() instant of the swap's handoff — when the stowed item
 * is gone and the incoming one starts out of the pocket. That is the moment
 * the equip swish sounds; a swap begun straight at the handoff (nothing to
 * stow) hands off immediately.
 */
export function getHeldItemSwapHandoffAtMs(swap: HeldItemSwap): number {
  return swap.startedAtMs + HELD_ITEM_SWAP_HANDOFF * HELD_ITEM_SWAP_DURATION_MS;
}

/** Whether the swap has fully played out at `nowMs`. */
export function isHeldItemSwapFinished(
  swap: HeldItemSwap,
  nowMs: number,
): boolean {
  return getHeldItemSwapProgress(swap, nowMs) >= 1;
}

/**
 * Which item the hand shows at this progress: the outgoing item while it is
 * being stowed, the incoming one from the handoff on.
 */
export function getHeldItemSwapShownItem(
  swap: HeldItemSwap,
  progress: number,
): ItemTypeId | null {
  return progress < HELD_ITEM_SWAP_HANDOFF ? swap.outgoing : swap.incoming;
}

/**
 * How "stowed" the shown item is at this progress: 0 fully in hand at either
 * end of the swap, 1 fully in the pocket at the handoff. Shaped by |cos| so
 * the item leaves the hand and settles back into it with no jolt, and is
 * exactly gone at the handoff frame where the model switches.
 */
function getStowedAmount(progress: number): number {
  return 1 - Math.abs(Math.cos(clamp01(progress) * Math.PI));
}

/** The transform to apply to the shown item at this progress. */
export function getHeldItemSwapPose(progress: number): HeldItemSwapPose {
  const stowed: number = getStowedAmount(progress);
  return {
    scale: 1 - stowed,
    pocketDrop: HELD_ITEM_SWAP_POCKET_DROP * stowed,
    tuckRadians: HELD_ITEM_SWAP_TUCK_RADIANS * stowed,
  };
}

export interface BeginHeldItemSwapOpts {
  /** The swap in flight, if any (a finished one counts as none). */
  current: HeldItemSwap | null;
  /** The item in hand while no swap is in flight. */
  held: ItemTypeId | null;
  /** The item to end up holding. */
  incoming: ItemTypeId | null;
  nowMs: number;
}

/**
 * Start swapping to `incoming`.
 *
 * With nothing in flight the swap stows whatever is held — or, when the hand
 * is empty, skips the stow entirely and starts at the handoff so the new item
 * grows out of the pocket right away.
 *
 * Interrupting a swap (flicking through several hotbar slots) must never
 * make the item pop: the new swap stows *whatever is visible right now*,
 * starting from the progress at which it is currently that size. In the stow
 * phase that is simply the same progress with the incoming item retargeted;
 * in the draw phase the half-drawn item goes back at the mirrored progress
 * (the pose curve is symmetric around the handoff), so it shrinks from
 * exactly where it was.
 */
export function beginHeldItemSwap(opts: BeginHeldItemSwapOpts): HeldItemSwap {
  const { current, incoming, nowMs } = opts;
  const progress: number = current
    ? getHeldItemSwapProgress(current, nowMs)
    : 1;
  const outgoing: ItemTypeId | null =
    current && progress < 1
      ? getHeldItemSwapShownItem(current, progress)
      : opts.held;

  let startProgress: number;
  if (progress >= 1) {
    startProgress = outgoing === null ? HELD_ITEM_SWAP_HANDOFF : 0;
  } else if (progress < HELD_ITEM_SWAP_HANDOFF) {
    startProgress = progress;
  } else {
    startProgress = 1 - progress;
  }

  return {
    outgoing,
    incoming,
    startedAtMs: nowMs - startProgress * HELD_ITEM_SWAP_DURATION_MS,
  };
}
