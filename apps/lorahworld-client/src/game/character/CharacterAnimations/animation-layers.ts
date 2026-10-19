// animation-layers.ts
//
// Upper-body clips (a bow being drawn and loosed) play over the legs of the
// movement clip instead of replacing the whole body, so an archer can walk
// while aiming. The split is by track: a movement clip's *lower-body*
// variant keeps only the tracks below the waist, and an upper-body clip only
// animates what is above it, so the two never fight over a bone and the
// mixer needs no blending masks.

import type { AnimationClipConfig } from "./AnimationClipConfig";

/** Rig groups that belong to the legs (see `CharacterBodyPartEnum`). */
export const LOWER_BODY_PARTS: readonly string[] = [
  "legLeft",
  "legRight",
  "lowerLegLeft",
  "lowerLegRight",
  "footLeft",
  "footRight",
];

/**
 * Whether a keyframe track (named `<node>.<property>`, as three.js names
 * them) belongs to the lower body: anything on the legs, plus the torso's
 * *position* — the bob and the crouch's hip drop move the whole upper body
 * with the legs, while the torso's rotation (its lean and twist) is the
 * upper body's to pose.
 */
export function isLowerBodyTrackName(trackName: string): boolean {
  const dot: number = trackName.lastIndexOf(".");
  const node: string = dot >= 0 ? trackName.slice(0, dot) : trackName;
  const property: string = dot >= 0 ? trackName.slice(dot + 1) : "";
  if (LOWER_BODY_PARTS.includes(node)) {
    return true;
  }
  return node === "torso" && property === "position";
}

/** Suffix of the action key a movement clip's lower-body variant plays under. */
const LOWER_BODY_ACTION_SUFFIX = ":lower_body" as const;

/** The action key of a clip's lower-body variant. */
export function lowerBodyActionKey(clip_id: string): string {
  return `${clip_id}${LOWER_BODY_ACTION_SUFFIX}`;
}

/** Whether a clip plays over the movement clip's legs (see `upperBody`). */
export function isUpperBodyClipConfig(config: Pick<AnimationClipConfig, "upperBody">): boolean {
  return config.upperBody === true;
}

/**
 * Rig groups that carry the whole body, legs and all (see
 * `CharacterBodyPartEnum`): neither half's to pose under layering.
 */
export const WHOLE_BODY_PARTS: readonly string[] = ["body"];

/**
 * Whether an upper-body clip's keyframes stay above the waist: the check
 * that makes layering safe (a leg track in one would fight the legs of the
 * movement clip underneath, and spinning the whole body would carry them).
 */
export function upperBodyClipTouchesOnlyUpperBody(config: AnimationClipConfig): boolean {
  return config.keyframes.every((keyframe) =>
    Object.entries(keyframe.transforms).every(([node, transform]) => {
      if (LOWER_BODY_PARTS.includes(node) || WHOLE_BODY_PARTS.includes(node)) {
        return false;
      }
      return !(node === "torso" && transform.position !== undefined);
    }),
  );
}
