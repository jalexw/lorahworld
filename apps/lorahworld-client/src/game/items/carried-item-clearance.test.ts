// A long item carried through the stride — the sword above all — must never
// pass through its bearer: posed on a mirror of the rig (rig-skeleton) by
// the real clips and the real carry pose, for every build and body type,
// sampled through every movement clip that keeps the carry pose.

import { describe, expect, test } from "bun:test";
import {
  PlayerModelShape,
  rigStyleIds,
  type BodyType,
  type IPlayerModelShape,
} from "@lorahworld/common/player";
import {
  GRIMOIRE_ITEM_TYPE_IDS,
  WAND_ITEM_TYPE_IDS,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";
import type { AnimationClipConfig } from "@/game/character/CharacterAnimations/AnimationClipConfig";
import idle from "@/game/character/CharacterAnimations/clips/idle";
import walking from "@/game/character/CharacterAnimations/clips/walking";
import running from "@/game/character/CharacterAnimations/clips/running";
import sprinting from "@/game/character/CharacterAnimations/clips/sprinting";
import { createCrouchingClip } from "@/game/character/CharacterAnimations/clips/crouching";
import { createCrouchWalkingClip } from "@/game/character/CharacterAnimations/clips/crouch-walking";
import { createRigSkeleton } from "@/game/character/pose/rig-skeleton";
import {
  createBodyVolumes,
  findBodyIntrusion,
  type BodyVolumeId,
  type IBodyIntrusion,
} from "@/game/character/pose/rig-clearance";
import {
  applyCarryPose,
  createClipSampler,
  posedSilhouette,
} from "@/game/character/pose/pose-clip";
import { getHeldItemGrip } from "./HeldItemGrip";
import { getCarriedArmRotations, getHeldItemCarryPoseTarget } from "./heldItemCarryPose";
import { HELD_ITEM_SILHOUETTES } from "./held-item-silhouettes";

const BODY_TYPES: readonly BodyType[] = ["male", "female"];
const SAMPLES_PER_CLIP = 48;

/** Every clip that plays while an item is carried (the carry pose kept). */
function carryingClips(shape: IPlayerModelShape): readonly AnimationClipConfig[] {
  return [idle, walking, running, sprinting, createCrouchingClip(shape), createCrouchWalkingClip(shape)];
}

const UPPER_BODY: readonly BodyVolumeId[] = [
  "head",
  "torso",
  "shoulderLeft",
  "shoulderRight",
  "upperArmLeft",
  "upperArmRight",
  "forearmLeft",
];

interface IWorstIntrusion extends IBodyIntrusion {
  readonly where: string;
}

/** The deepest the carried item reaches into its bearer, anywhere, or null. */
function worstIntrusion(
  item_type_id: ItemTypeId,
  volumeIds?: readonly BodyVolumeId[],
  swingDamping?: number,
): IWorstIntrusion | null {
  const silhouette = HELD_ITEM_SILHOUETTES[item_type_id]!;
  let worst: IWorstIntrusion | null = null;
  for (const rigStyle of rigStyleIds) {
    for (const bodyType of BODY_TYPES) {
      const shape = new PlayerModelShape({ rigStyle, bodyType });
      const skeleton = createRigSkeleton(shape, getHeldItemGrip(item_type_id).forward_tilt_radians);
      for (const clip of carryingClips(shape)) {
        const sampler = createClipSampler(skeleton, clip);
        for (let i = 0; i < SAMPLES_PER_CLIP; i++) {
          const time: number = (clip.duration * i) / SAMPLES_PER_CLIP;
          sampler.sample(time);
          applyCarryPose(skeleton, item_type_id, 1);
          if (swingDamping !== undefined) {
            // The carry pose with another share of the swing taken back
            const pose = { ...getHeldItemCarryPoseTarget(item_type_id, 1), swingDamping };
            const rotations = getCarriedArmRotations(
              pose,
              skeleton.armRight.rotation.x,
              skeleton.lowerArmRight.rotation.x,
            );
            skeleton.carryShoulder.rotation.x = rotations.shoulderX;
            skeleton.carryElbow.rotation.x = rotations.elbowX;
            skeleton.root.updateMatrixWorld(true);
          }
          const hit = findBodyIntrusion(
            createBodyVolumes(skeleton, shape, bodyType),
            posedSilhouette(skeleton, silhouette),
            silhouette.radius,
            volumeIds,
          );
          if (hit && (worst === null || hit.depth > worst.depth)) {
            worst = { ...hit, where: `${rigStyle} ${bodyType} ${clip.id} at ${time.toFixed(2)} s` };
          }
        }
        sampler.stop();
      }
    }
  }
  return worst;
}

describe("a carried weapon keeps clear of its bearer", () => {
  test("the sword never passes through the shoulder, the head or anything else", () => {
    expect(worstIntrusion("iron_sword")).toBeNull();
  });

  test("nor does the battleaxe", () => {
    expect(worstIntrusion("iron_battleaxe")).toBeNull();
  });

  test("the sword would, swung through the stride with no swing taken back", () => {
    // What the carry pose is for: a jog's elbow, bent near a right angle on
    // top of the carry, turns the blade back into the shoulder and the head
    expect(worstIntrusion("iron_sword", undefined, 0)).not.toBeNull();
  });

  test("the tools and staves keep clear of the head, shoulders, arms and body", () => {
    for (const item_type_id of [
      "tree_stick",
      "stone_axe",
      "hoe",
      "fire_staff",
      "water_staff",
      "wind_staff",
      "earth_staff",
      "healing_staff",
    ] as const) {
      expect([item_type_id, worstIntrusion(item_type_id, UPPER_BODY)]).toEqual([item_type_id, null]);
    }
  });

  test("every wand is held and drawn alike, and so is every grimoire", () => {
    for (const ids of [WAND_ITEM_TYPE_IDS, GRIMOIRE_ITEM_TYPE_IDS]) {
      for (const id of ids) {
        expect(getHeldItemGrip(id)).toBe(getHeldItemGrip(ids[0]));
        expect(HELD_ITEM_SILHOUETTES[id]).toBe(HELD_ITEM_SILHOUETTES[ids[0]]);
      }
    }
  });

  test("a wand keeps clear of the head, shoulders, arms and body", () => {
    expect(worstIntrusion("mage_wand", UPPER_BODY)).toBeNull();
  });

  test("a torch, flame and all, keeps clear of the head, shoulders, arms and body", () => {
    expect(worstIntrusion("torch", UPPER_BODY)).toBeNull();
  });

  test("a grimoire carried before the chest never passes through its bearer", () => {
    expect(worstIntrusion("grimoire_hellfire")).toBeNull();
  });
});
