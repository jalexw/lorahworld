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

function createTracksFromTransform(config: AnimationClipConfig, refKey: string): readonly KeyframeTrack[] {
  const tracks: KeyframeTrack[] = []

  // Collect all keyframes for this ref
  const times: number[] = []
  const positionValues: number[] = []
  const rotationValues: number[] = [] // Will store quaternion values
  const scaleValues: number[] = []

  // Temporary objects for rotation conversion
  const euler = new Euler();
  const quaternion = new Quaternion();

  config.keyframes.forEach(keyframe => {
    const transform = keyframe.transforms[refKey]
    if (transform) {
      times.push(keyframe.time)

      // Position
      if (transform.position) {
        positionValues.push(...transform.position)
      } else {
        positionValues.push(0, 0, 0) // Default position
      }

      // Rotation - Convert Euler angles to Quaternion
      if (transform.rotation) {
        euler.set(transform.rotation[0], transform.rotation[1], transform.rotation[2]);
        quaternion.setFromEuler(euler);
        rotationValues.push(quaternion.x, quaternion.y, quaternion.z, quaternion.w);
      } else {
        rotationValues.push(0, 0, 0, 1) // Default quaternion (no rotation)
      }

      // Scale
      if (transform.scale) {
        scaleValues.push(...transform.scale)
      } else {
        scaleValues.push(1, 1, 1) // Default scale
      }
    }
  })

  if (times.length > 0) {
    // Create tracks
    if (positionValues.some(v => v !== 0)) {
      tracks.push(new VectorKeyframeTrack(
        `${refKey}.position`, times, positionValues
      ))
    }

    if (rotationValues.some((v, i) => i < rotationValues.length - 1 ? v !== 0 : v !== 1)) {
      tracks.push(new QuaternionKeyframeTrack(
        `${refKey}.quaternion`, times, rotationValues
      ))
    }

    if (scaleValues.some(v => v !== 1)) {
      tracks.push(new VectorKeyframeTrack(
        `${refKey}.scale`, times, scaleValues
      ))
    }
  }

  return tracks;
}

function createClipFromClipConfig(config: AnimationClipConfig): AnimationClip {
  // Create tracks for each animated property
  const tracks: KeyframeTrack[] = Object.keys(config.keyframes[0]?.transforms || {}).flatMap(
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
