"use client";

import { AnimationClip, type KeyframeTrack, VectorKeyframeTrack } from "three";
import type { AnimationClipConfig } from "@/game/character";

function createTracksFromTransform(config: AnimationClipConfig, refKey: string): readonly KeyframeTrack[] {
  const tracks: KeyframeTrack[] = []

  // Collect all keyframes for this ref
  const times: number[] = []
  const positionValues: number[] = []
  const rotationValues: number[] = []
  const scaleValues: number[] = []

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

      // Rotation
      if (transform.rotation) {
        rotationValues.push(...transform.rotation)
      } else {
        rotationValues.push(0, 0, 0) // Default rotation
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

    if (rotationValues.some((v, i) => i % 3 === 2 ? v !== 0 : v !== 0)) {
      tracks.push(new VectorKeyframeTrack(
        `${refKey}.rotation`, times, rotationValues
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
