// pose-clip.ts
//
// Posing a `rig-skeleton` the way the game poses the rig: a clip played by
// a three.js `AnimationMixer` at a moment of its run, the held item's carry
// pose laid over it as `useHeldItemCarryPose` lays it (taking back the
// grip's share of the arm's swing), and the held item's silhouette read
// back in the rig's space. For the animation tests.

import { AnimationMixer, LoopOnce, type AnimationAction, type Vector3 } from "three";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import type { AnimationClipConfig } from "@/game/character/CharacterAnimations/AnimationClipConfig";
import CharacterClipFactory from "@/game/character/CharacterAnimations/CharacterClipFactory";
import {
  getCarriedArmRotations,
  getHeldItemCarryPoseTarget,
} from "@/game/items/heldItemCarryPose";
import type { IHeldItemSilhouette } from "@/game/items/held-item-silhouettes";
import type { IRigSkeleton } from "./rig-skeleton";

export interface IClipSampler {
  /** Pose the skeleton at `time` seconds into the clip. */
  sample(time: number): void;
  stop(): void;
}

/** Play a clip on the skeleton, ready to be sampled at any moment. */
export function createClipSampler(
  skeleton: IRigSkeleton,
  config: AnimationClipConfig,
): IClipSampler {
  const mixer = new AnimationMixer(skeleton.root);
  const action: AnimationAction = mixer.clipAction(CharacterClipFactory.createClip(config));
  if (!config.loop) {
    // A one-shot holds its last pose at its end, as the game plays it
    action.setLoop(LoopOnce, 1);
    action.clampWhenFinished = true;
  }
  action.play();
  return {
    sample(time: number): void {
      mixer.setTime(time);
      skeleton.root.updateMatrixWorld(true);
    },
    stop(): void {
      mixer.stopAllAction();
      mixer.uncacheRoot(skeleton.root);
    },
  };
}

/**
 * Lay the held item's carry pose over the clip's pose (the clip already
 * sampled): `carryWeight` 1 while a clip that keeps it plays, 0 through a
 * strike, as the mixer reports it.
 */
export function applyCarryPose(
  skeleton: IRigSkeleton,
  item_type_id: ItemTypeId,
  carryWeight: number,
): void {
  const rotations = getCarriedArmRotations(
    getHeldItemCarryPoseTarget(item_type_id, carryWeight),
    skeleton.armRight.rotation.x,
    skeleton.lowerArmRight.rotation.x,
  );
  skeleton.carryShoulder.rotation.x = rotations.shoulderX;
  skeleton.carryElbow.rotation.x = rotations.elbowX;
  skeleton.carryItem.rotation.x = rotations.itemX;
  skeleton.root.updateMatrixWorld(true);
}

/** The held item's silhouette, posed, in the rig's space. */
export function posedSilhouette(
  skeleton: IRigSkeleton,
  silhouette: IHeldItemSilhouette,
): Vector3[] {
  return silhouette.points.map((point) => skeleton.item.localToWorld(point.clone()));
}
