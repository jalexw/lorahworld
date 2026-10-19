// Every melee strike's animation: the clip it plays (one of its own for
// the sword's and the battleaxe's strikes), for exactly the clip's length,
// and — posed on a mirror of the rig (rig-skeleton) for every build and
// body type — a weapon that never passes through its bearer, a left hand
// that closes on it for the two-handed blows, feet that stay on the ground
// (but for the earthshaker's leap), and an end in the carry pose.

import { describe, expect, test } from "bun:test";
import { Vector3 } from "three";
import {
  meleeStrikeIds,
  getMeleeStrikeDefinition,
  type MeleeStrikeId,
} from "@lorahworld/common/Combat";
import {
  getItemTypeDefinition,
  itemTypeIds,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";
import {
  PlayerModelShape,
  rigStyleIds,
  type BodyType,
} from "@lorahworld/common/player";
import type { AnimationClipConfig } from "@/game/character/CharacterAnimations/AnimationClipConfig";
import {
  isUpperBodyClipConfig,
  upperBodyClipTouchesOnlyUpperBody,
} from "@/game/character/CharacterAnimations/animation-layers";
import attacking from "@/game/character/CharacterAnimations/clips/attacking";
import swordSlash from "@/game/character/CharacterAnimations/clips/strikes/sword-slash";
import swordThrust from "@/game/character/CharacterAnimations/clips/strikes/sword-thrust";
import swordCrushingBlow from "@/game/character/CharacterAnimations/clips/strikes/sword-crushing-blow";
import swordWhirlwind from "@/game/character/CharacterAnimations/clips/strikes/sword-whirlwind";
import axeCleave from "@/game/character/CharacterAnimations/clips/strikes/axe-cleave";
import axeReapingSweep from "@/game/character/CharacterAnimations/clips/strikes/axe-reaping-sweep";
import axeSunder from "@/game/character/CharacterAnimations/clips/strikes/axe-sunder";
import axeEarthshaker from "@/game/character/CharacterAnimations/clips/strikes/axe-earthshaker";
import { createRigSkeleton, rigPositionOf } from "@/game/character/pose/rig-skeleton";
import {
  bodyVolumeIds,
  createBodyVolumes,
  findBodyIntrusion,
  type BodyVolumeId,
} from "@/game/character/pose/rig-clearance";
import {
  applyCarryPose,
  createClipSampler,
  posedSilhouette,
} from "@/game/character/pose/pose-clip";
import { getHeldItemGrip } from "@/game/items/HeldItemGrip";
import { HELD_ITEM_SILHOUETTES } from "@/game/items/held-item-silhouettes";
import { STRIKE_ANIMATIONS, getStrikeAnimation } from "./strike-animations";

const CLIPS: Record<string, AnimationClipConfig> = Object.fromEntries(
  [
    attacking,
    swordSlash,
    swordThrust,
    swordCrushingBlow,
    swordWhirlwind,
    axeCleave,
    axeReapingSweep,
    axeSunder,
    axeEarthshaker,
  ].map((clip) => [clip.id, clip]),
);

function clipOf(strike_id: MeleeStrikeId): AnimationClipConfig {
  return CLIPS[getStrikeAnimation(strike_id).clip_id]!;
}

/** The strikes a weapon of a tree makes: the sword's and the battleaxe's. */
const WEAPON_STRIKES: readonly MeleeStrikeId[] = meleeStrikeIds.filter(
  (strike_id) => getMeleeStrikeDefinition(strike_id).skill_tree_id !== undefined,
);

/** The weapon that makes a strike: its own, or the one its tree's techniques bind to. */
function weaponFor(strike_id: MeleeStrikeId): ItemTypeId {
  const tree = getMeleeStrikeDefinition(strike_id).skill_tree_id;
  const weapon = itemTypeIds.find((item_type_id) => {
    const definition = getItemTypeDefinition(item_type_id);
    return definition.use_action?.kind === "melee" && definition.ability_slots?.tree_id === tree;
  });
  if (!weapon) {
    throw new Error(`No weapon makes '${strike_id}'`);
  }
  return weapon;
}

/**
 * When each two-handed blow lands (its clip's strike keyframe): the left
 * hand is on the weapon by then.
 */
const TWO_HANDED_IMPACTS: Partial<Record<MeleeStrikeId, number>> = {
  crushing_blow: 0.32,
  cleave: 0.24,
  reaping_sweep: 0.2,
  sunder: 0.36,
  earthshaker: 0.4,
};

const BODY_TYPES: readonly BodyType[] = ["male", "female"];
const SAMPLES_PER_CLIP = 40;
/** The left forearm reaches for the haft in a two-handed blow, so it may touch it. */
const STRUCK_VOLUMES: readonly BodyVolumeId[] = bodyVolumeIds.filter(
  (volume) => volume !== "forearmLeft",
);

interface IStrikePoseVisitor {
  (pose: {
    strike_id: MeleeStrikeId;
    skeleton: ReturnType<typeof createRigSkeleton>;
    shape: PlayerModelShape;
    bodyType: BodyType;
    time: number;
    where: string;
  }): void;
}

/** Walk every strike's clip, posed through its run, on every build and body type. */
function forEachStrikePose(visit: IStrikePoseVisitor, samples: number = SAMPLES_PER_CLIP): void {
  for (const strike_id of WEAPON_STRIKES) {
    const clip = clipOf(strike_id);
    const weapon = weaponFor(strike_id);
    for (const rigStyle of rigStyleIds) {
      for (const bodyType of BODY_TYPES) {
        const shape = new PlayerModelShape({ rigStyle, bodyType });
        const skeleton = createRigSkeleton(shape, getHeldItemGrip(weapon).forward_tilt_radians);
        const sampler = createClipSampler(skeleton, clip);
        for (let i = 0; i <= samples; i++) {
          const time: number = (clip.duration * i) / samples;
          sampler.sample(time);
          // A strike plays without the carry pose
          applyCarryPose(skeleton, weapon, 0);
          visit({
            strike_id,
            skeleton,
            shape,
            bodyType,
            time,
            where: `${strike_id} ${rigStyle} ${bodyType} at ${time.toFixed(2)} s`,
          });
        }
        sampler.stop();
      }
    }
  }
}

describe("strike animations", () => {
  test("every strike plays a clip for exactly that clip's length, from the rest pose", () => {
    for (const strike_id of meleeStrikeIds) {
      const animation = STRIKE_ANIMATIONS[strike_id];
      const clip = clipOf(strike_id);
      expect([strike_id, clip.id]).toEqual([strike_id, animation.clip_id]);
      expect([strike_id, animation.duration_seconds]).toEqual([strike_id, clip.duration]);
      expect(clip.loop).toBeFalse();
      expect(clip.carriesHeldItem).toBeFalse();
    }
  });

  test("the sword's and the battleaxe's strikes each have a clip and a sound of their own", () => {
    const clips = WEAPON_STRIKES.map((strike_id) => STRIKE_ANIMATIONS[strike_id].clip_id);
    const sounds = WEAPON_STRIKES.map((strike_id) => STRIKE_ANIMATIONS[strike_id].sound);
    expect(new Set(clips).size).toBe(WEAPON_STRIKES.length);
    expect(new Set(sounds).size).toBe(WEAPON_STRIKES.length);
    expect(clips).not.toContain(STRIKE_ANIMATIONS.swing.clip_id);
  });

  test("the weapons' own quick strikes are struck from the waist up, so the legs keep moving", () => {
    for (const strike_id of ["sword_slash", "cleave"] as const) {
      expect(isUpperBodyClipConfig(clipOf(strike_id))).toBeTrue();
      expect(upperBodyClipTouchesOnlyUpperBody(clipOf(strike_id))).toBeTrue();
    }
  });

  test("the weapon never passes through its bearer's head, body, shoulders, arms or legs", () => {
    const intrusions: string[] = [];
    forEachStrikePose(({ strike_id, skeleton, shape, bodyType, where }) => {
      const silhouette = HELD_ITEM_SILHOUETTES[weaponFor(strike_id)]!;
      const hit = findBodyIntrusion(
        createBodyVolumes(skeleton, shape, bodyType),
        posedSilhouette(skeleton, silhouette),
        silhouette.radius,
        STRUCK_VOLUMES,
      );
      if (hit) {
        intrusions.push(`${where}: ${hit.volume} by ${hit.depth.toFixed(3)}`);
      }
    });
    expect(intrusions).toEqual([]);
  });

  test("the two-handed blows close the left hand on the weapon as they land", () => {
    for (const [strike_id, impact] of Object.entries(TWO_HANDED_IMPACTS) as [MeleeStrikeId, number][]) {
      const weapon = weaponFor(strike_id);
      // Posed on the classic rig; the petite one's shorter reach leaves a
      // little more room between the hands
      for (const [rigStyle, reach] of [["classic", 0.1], ["petite", 0.25]] as const) {
        const shape = new PlayerModelShape({ rigStyle });
        const skeleton = createRigSkeleton(shape, getHeldItemGrip(weapon).forward_tilt_radians);
        const sampler = createClipSampler(skeleton, clipOf(strike_id));
        sampler.sample(impact);
        applyCarryPose(skeleton, weapon, 0);
        // How far the left hand is from the grip, along the haft or hilt
        const a = skeleton.item.localToWorld(new Vector3(0, -0.2, 0));
        const b = skeleton.item.localToWorld(new Vector3(0, 0.45, 0));
        const hand = rigPositionOf(skeleton.joints.handLeft);
        const along = b.clone().sub(a);
        const t = Math.min(1, Math.max(0, hand.clone().sub(a).dot(along) / along.lengthSq()));
        const gap: number = a.clone().addScaledVector(along, t).distanceTo(hand);
        expect([strike_id, rigStyle, gap < reach]).toEqual([strike_id, rigStyle, true]);
        sampler.stop();
      }
    }
  });

  test("the feet stay on the ground, but for the earthshaker's leap", () => {
    const slips: string[] = [];
    forEachStrikePose(({ strike_id, skeleton, shape, time, where }) => {
      const rest: number = shape.ankleLeft.y;
      const leaping: boolean = strike_id === "earthshaker" && time > 0.02 && time < 0.4;
      for (const ankle of [skeleton.joints.ankleLeft, skeleton.joints.ankleRight]) {
        const y: number = rigPositionOf(ankle).y;
        // Never more than a little into the ground, nor (standing) off it
        if (y < rest - 0.05 || (!leaping && y > rest + 0.1)) {
          slips.push(`${where}: ankle at ${y.toFixed(2)} (rest ${rest.toFixed(2)})`);
        }
      }
    }, 20);
    expect(slips).toEqual([]);
  });

  test("the whirlwind turns the whole body once round, a quarter turn at a time", () => {
    const yaws: number[] = swordWhirlwind.keyframes.map(
      (keyframe) => keyframe.transforms.body?.rotation?.[1] ?? 0,
    );
    expect(yaws[yaws.length - 1]!).toBeCloseTo(-2 * Math.PI, 1);
    for (let i = 1; i < yaws.length; i++) {
      // Slerped between keys, so no step may reach half a turn
      expect(Math.abs(yaws[i]! - yaws[i - 1]!)).toBeLessThan(Math.PI / 2 + 0.01);
    }
  });

  test("every weapon strike ends in its weapon's carry pose, so the carry eases back in", () => {
    for (const strike_id of WEAPON_STRIKES) {
      const grip = getHeldItemGrip(weaponFor(strike_id));
      const last = clipOf(strike_id).keyframes.at(-1)!.transforms;
      expect(last.armRight?.rotation).toEqual([-grip.shoulder_raise_radians, 0, 0]);
      expect(last.lowerArmRight?.rotation).toEqual([-grip.elbow_bend_radians, 0, 0]);
      expect(last.handRight?.rotation).toEqual([
        grip.shoulder_raise_radians + grip.elbow_bend_radians,
        0,
        0,
      ]);
    }
  });
});
