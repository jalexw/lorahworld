"use client";

import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import {
  NEUTRAL_HELD_ITEM_CARRY_POSE,
  easeHeldItemCarryPose,
  getCarriedArmRotations,
  getHeldItemCarryPoseTarget,
  type HeldItemCarryPose,
} from "./heldItemCarryPose";

export interface HeldItemCarryPoseGroups {
  /** Attach to the unanimated group wrapping the animated shoulder group. */
  shoulderGroupRef: RefObject<Group | null>;
  /** Attach to the animated shoulder group itself (the arm the clips swing). */
  armGroupRef: RefObject<Group | null>;
  /** Attach to the unanimated group wrapping the animated elbow group. */
  elbowGroupRef: RefObject<Group | null>;
  /** Attach to the animated elbow group itself (the forearm the clips bend). */
  lowerArmGroupRef: RefObject<Group | null>;
  /** Attach to the group at the hand holding the item (outside the swap). */
  itemGroupRef: RefObject<Group | null>;
}

/**
 * Drives the weapon arm's carry pose ({@link heldItemCarryPose}) every
 * frame: eases the three groups toward the pose the held item's grip asks
 * for, scaled by `carryWeightRef` — the animation mixer's share of clips
 * that keep the carry pose (see `useCharacterAnimations`), taken as 1 when
 * the rig is not animated at all — and takes back the grip's share of the
 * arm swing the clip has just put on the animated groups.
 *
 * The groups are wrappers the animation clips never target, so the pose and
 * the clip's own arm motion compose; the swing taken back is read off the
 * animated groups, which the mixer has already posed this frame (it runs
 * at `CHARACTER_TRANSFORM_FRAME_PRIORITY`, ahead of this).
 */
export function useHeldItemCarryPose(
  item_type_id: ItemTypeId | null,
  carryWeightRef: RefObject<number> | undefined,
): HeldItemCarryPoseGroups {
  const shoulderGroupRef = useRef<Group>(null);
  const armGroupRef = useRef<Group>(null);
  const elbowGroupRef = useRef<Group>(null);
  const lowerArmGroupRef = useRef<Group>(null);
  const itemGroupRef = useRef<Group>(null);
  const poseRef = useRef<HeldItemCarryPose>(NEUTRAL_HELD_ITEM_CARRY_POSE);

  useFrame((_state, delta: number) => {
    const weight: number = carryWeightRef?.current ?? 1;
    const target = getHeldItemCarryPoseTarget(item_type_id, weight);
    const pose = easeHeldItemCarryPose(poseRef.current, target, delta);
    poseRef.current = pose;
    const rotations = getCarriedArmRotations(
      pose,
      armGroupRef.current?.rotation.x ?? 0,
      lowerArmGroupRef.current?.rotation.x ?? 0,
    );

    const shoulder = shoulderGroupRef.current;
    if (shoulder) {
      shoulder.rotation.x = rotations.shoulderX;
    }
    const elbow = elbowGroupRef.current;
    if (elbow) {
      elbow.rotation.x = rotations.elbowX;
    }
    const item = itemGroupRef.current;
    if (item) {
      item.rotation.x = rotations.itemX;
    }
  });

  return {
    shoulderGroupRef,
    armGroupRef,
    elbowGroupRef,
    lowerArmGroupRef,
    itemGroupRef,
  };
}

export default useHeldItemCarryPose;
