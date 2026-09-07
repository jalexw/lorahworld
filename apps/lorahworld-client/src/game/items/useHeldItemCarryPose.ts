"use client";

import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import {
  NEUTRAL_HELD_ITEM_CARRY_POSE,
  easeHeldItemCarryPose,
  getHeldItemCarryPoseTarget,
  type HeldItemCarryPose,
} from "./heldItemCarryPose";

export interface HeldItemCarryPoseGroups {
  /** Attach to the unanimated group wrapping the animated shoulder group. */
  shoulderGroupRef: RefObject<Group | null>;
  /** Attach to the unanimated group wrapping the animated elbow group. */
  elbowGroupRef: RefObject<Group | null>;
  /** Attach to the group at the hand holding the item (outside the swap). */
  itemGroupRef: RefObject<Group | null>;
}

/**
 * Drives the weapon arm's carry pose ({@link heldItemCarryPose}) every
 * frame: eases the three groups toward the pose the held item's grip asks
 * for, scaled by `carryWeightRef` — the animation mixer's share of clips
 * that keep the carry pose (see `useCharacterAnimations`), taken as 1 when
 * the rig is not animated at all.
 *
 * The groups are wrappers the animation clips never target, so the pose and
 * the clip's own arm motion compose regardless of which frame callback
 * runs first.
 */
export function useHeldItemCarryPose(
  item_type_id: ItemTypeId | null,
  carryWeightRef: RefObject<number> | undefined,
): HeldItemCarryPoseGroups {
  const shoulderGroupRef = useRef<Group>(null);
  const elbowGroupRef = useRef<Group>(null);
  const itemGroupRef = useRef<Group>(null);
  const poseRef = useRef<HeldItemCarryPose>(NEUTRAL_HELD_ITEM_CARRY_POSE);

  useFrame((_state, delta: number) => {
    const weight: number = carryWeightRef?.current ?? 1;
    const target = getHeldItemCarryPoseTarget(item_type_id, weight);
    const pose = easeHeldItemCarryPose(poseRef.current, target, delta);
    poseRef.current = pose;

    const shoulder = shoulderGroupRef.current;
    if (shoulder) {
      shoulder.rotation.x = pose.shoulderRotationX;
    }
    const elbow = elbowGroupRef.current;
    if (elbow) {
      elbow.rotation.x = pose.elbowRotationX;
    }
    const item = itemGroupRef.current;
    if (item) {
      item.rotation.x = pose.itemRotationX;
    }
  });

  return { shoulderGroupRef, elbowGroupRef, itemGroupRef };
}

export default useHeldItemCarryPose;
