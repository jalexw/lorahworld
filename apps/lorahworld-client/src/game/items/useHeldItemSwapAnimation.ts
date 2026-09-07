"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import {
  beginHeldItemSwap,
  getHeldItemSwapPose,
  getHeldItemSwapProgress,
  getHeldItemSwapShownItem,
  type HeldItemSwap,
} from "./heldItemSwap";

/**
 * A scale of exactly 0 makes the item group's world matrix singular; keep a
 * sliver of size so three.js never has to invert a degenerate matrix, while
 * still drawing nothing visible.
 */
const MIN_RENDER_SCALE = 1e-3;

export interface HeldItemSwapAnimation {
  /**
   * The item type to render in the hand right now: the item that was held
   * until a swap's handoff, then the newly equipped one. Lags the requested
   * item by the stow half of a swap.
   */
  shownItemTypeId: ItemTypeId | null;
  /**
   * Attach to the group wrapping the item model (outside its carry-tilt
   * group). Its scale, vertical offset and tip are driven every frame while
   * a swap plays, and reset to identity once it is done — keep the group
   * mounted even while nothing is shown so the pose is in place before the
   * incoming item's model mounts into it.
   */
  itemGroupRef: RefObject<Group | null>;
  /**
   * The swap in flight (null when none), for callers animating something
   * alongside the item — the first-person hand dips into the pocket with it.
   * Read from the frame loop, never subscribed to.
   */
  swapRef: RefObject<HeldItemSwap | null>;
}

/**
 * Plays the pocket swap ({@link heldItemSwap}) whenever `itemTypeId` changes:
 * the shown item keeps rendering while it shrinks into the pocket, then the
 * requested item takes over and grows back out. The initial item mounts in
 * hand with no animation, and a change mid-swap re-targets the running swap
 * instead of restarting it (see `beginHeldItemSwap`).
 *
 * Timing is read off `performance.now()` in the frame loop, like the one-shot
 * combat actions, so the only React re-render a swap causes is the one at
 * its handoff that switches the rendered item model.
 *
 * The pocket tuck tips the item further the way its carry tilt does, toward
 * +Z: both hands mount the group in a frame whose +Z is the way the
 * character faces (the first-person view model turns its grip about to get
 * there).
 */
export function useHeldItemSwapAnimation(
  itemTypeId: ItemTypeId | null,
): HeldItemSwapAnimation {
  const itemGroupRef = useRef<Group>(null);
  const swapRef = useRef<HeldItemSwap | null>(null);
  const [shownItemTypeId, setShownItemTypeId] = useState<ItemTypeId | null>(
    itemTypeId,
  );
  const shownRef = useRef<ItemTypeId | null>(itemTypeId);
  const requestedRef = useRef<ItemTypeId | null>(itemTypeId);

  useEffect(() => {
    if (requestedRef.current === itemTypeId) {
      return;
    }
    requestedRef.current = itemTypeId;
    swapRef.current = beginHeldItemSwap({
      current: swapRef.current,
      held: shownRef.current,
      incoming: itemTypeId,
      nowMs: performance.now(),
    });
  }, [itemTypeId]);

  useFrame(() => {
    const swap = swapRef.current;
    if (!swap) {
      return;
    }
    const progress: number = getHeldItemSwapProgress(swap, performance.now());

    const shown = getHeldItemSwapShownItem(swap, progress);
    if (shown !== shownRef.current) {
      shownRef.current = shown;
      setShownItemTypeId(shown);
    }

    const group = itemGroupRef.current;
    if (group) {
      const pose = getHeldItemSwapPose(progress);
      const scale: number = Math.max(pose.scale, MIN_RENDER_SCALE);
      group.scale.setScalar(scale);
      group.position.set(0, -pose.pocketDrop, 0);
      group.rotation.set(pose.tuckRadians, 0, 0);
    }

    if (progress >= 1) {
      swapRef.current = null;
      if (group) {
        group.scale.setScalar(1);
        group.position.set(0, 0, 0);
        group.rotation.set(0, 0, 0);
      }
    }
  });

  return { shownItemTypeId, itemGroupRef, swapRef };
}

export default useHeldItemSwapAnimation;
