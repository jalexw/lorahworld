"use client";

import {
  AnimationClip,
  type KeyframeTrack,
  VectorKeyframeTrack,
  QuaternionKeyframeTrack,
  Euler,
  Quaternion
} from "three";
import type { AnimationClipConfig } from "@/game/character";

/**
 * Builds the keyframe tracks for a single animated node (`refKey`).
 *
 * Each property (position / rotation / scale) becomes its own track, sampled
 * only at the keyframes that explicitly specify that property — keyframes that
 * omit it are skipped rather than filled with identity defaults, so authors
 * can key properties sparsely without snapping them back to the origin.
 */
function createTracksFromTransform(config: AnimationClipConfig, refKey: string): readonly KeyframeTrack[] {
  const tracks: KeyframeTrack[] = []

  const positionTimes: number[] = []
  const positionValues: number[] = []
  const rotationTimes: number[] = []
  const rotationValues: number[] = [] // Quaternion values
  const scaleTimes: number[] = []
  const scaleValues: number[] = []

  // Temporary objects for rotation conversion
  const euler = new Euler();
  const quaternion = new Quaternion();

  config.keyframes.forEach(keyframe => {
    const transform = keyframe.transforms[refKey]
    if (!transform) {
      return;
    }

    if (transform.position) {
      positionTimes.push(keyframe.time)
      positionValues.push(...transform.position)
    }

    // Rotation - Convert Euler angles to Quaternion
    if (transform.rotation) {
      rotationTimes.push(keyframe.time)
      euler.set(transform.rotation[0], transform.rotation[1], transform.rotation[2]);
      quaternion.setFromEuler(euler);
      rotationValues.push(quaternion.x, quaternion.y, quaternion.z, quaternion.w);
    }

    if (transform.scale) {
      scaleTimes.push(keyframe.time)
      scaleValues.push(...transform.scale)
    }
  })

  if (positionTimes.length > 0) {
    tracks.push(new VectorKeyframeTrack(
      `${refKey}.position`, positionTimes, positionValues
    ))
  }

  if (rotationTimes.length > 0) {
    tracks.push(new QuaternionKeyframeTrack(
      `${refKey}.quaternion`, rotationTimes, rotationValues
    ))
  }

  if (scaleTimes.length > 0) {
    tracks.push(new VectorKeyframeTrack(
      `${refKey}.scale`, scaleTimes, scaleValues
    ))
  }

  return tracks;
}

function createClipFromClipConfig(config: AnimationClipConfig): AnimationClip {
  // Animate every node referenced by any keyframe (not just the first one)
  const refKeys: readonly string[] = [...new Set(
    config.keyframes.flatMap(keyframe => Object.keys(keyframe.transforms))
  )];

  const tracks: KeyframeTrack[] = refKeys.flatMap(
    (refKey: string): readonly KeyframeTrack[] => createTracksFromTransform(config, refKey)
  );

  return new AnimationClip(config.id, config.duration, tracks)
}

export class CharacterClipFactory {
  public static createClip(config: AnimationClipConfig<string>): AnimationClip {
    return createClipFromClipConfig(config);
  }
}

export default CharacterClipFactory;
