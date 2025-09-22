"use client";


import { useRef, useEffect, useMemo, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { AnimationAction, AnimationClip, AnimationMixer, Clock, KeyframeTrack, LoopOnce, LoopRepeat, VectorKeyframeTrack, type Group } from 'three'

export interface AnimationRefs {
  groupRef: RefObject<Group | null>
  leftArmRef: RefObject<Group | null>
  rightArmRef: RefObject<Group | null>
  leftLegRef: RefObject<Group | null>
  rightLegRef: RefObject<Group | null>
  bodyRef: RefObject<Group | null>
}

export interface AnimationKeyframe {
  time: number
  transforms: {
    [k in keyof AnimationRefs]?: {
      position?: [number, number, number]
      rotation?: [number, number, number]
      scale?: [number, number, number]
    }
  }
}

interface AnimationClipConfig {
  name: string
  duration: number
  loop: boolean
  keyframes: AnimationKeyframe[]
}

// Animation definitions - easy to add new ones!
const ANIMATION_CLIPS: Record<string, AnimationClipConfig> = {
  idle: {
    name: 'idle',
    duration: 3.0,
    loop: true,
    keyframes: [
      {
        time: 0,
        transforms: {
          leftArmRef: { rotation: [0, 0, 0.3] },
          rightArmRef: { rotation: [0, 0, -0.3] },
          bodyRef: { position: [0, 0, 0] }
        }
      },
      {
        time: 1.5,
        transforms: {
          bodyRef: { position: [0, 0.02, 0] }
        }
      },
      {
        time: 3.0,
        transforms: {
          bodyRef: { position: [0, 0, 0] }
        }
      }
    ]
  },
  walking: {
    name: 'walking',
    duration: 1.0,
    loop: true,
    keyframes: [
      {
        time: 0,
        transforms: {
          leftArmRef: { rotation: [0.5, 0, 0.3] },
          rightArmRef: { rotation: [-0.5, 0, -0.3] },
          leftLegRef: { rotation: [-0.3, 0, 0] },
          rightLegRef: { rotation: [0.3, 0, 0] },
          bodyRef: { position: [0, 0, 0] }
        }
      },
      {
        time: 0.5,
        transforms: {
          leftArmRef: { rotation: [-0.5, 0, 0.3] },
          rightArmRef: { rotation: [0.5, 0, -0.3] },
          leftLegRef: { rotation: [0.3, 0, 0] },
          rightLegRef: { rotation: [-0.3, 0, 0] },
          bodyRef: { position: [0, 0.05, 0] }
        }
      },
      {
        time: 1.0,
        transforms: {
          leftArmRef: { rotation: [0.5, 0, 0.3] },
          rightArmRef: { rotation: [-0.5, 0, -0.3] },
          leftLegRef: { rotation: [-0.3, 0, 0] },
          rightLegRef: { rotation: [0.3, 0, 0] },
          bodyRef: { position: [0, 0, 0] }
        }
      }
    ]
  },
  jumping: {
    name: 'jumping',
    duration: 1.5,
    loop: true,
    keyframes: [
      {
        time: 0,
        transforms: {
          leftArmRef: { rotation: [-Math.PI/3, 0, Math.PI/6] },
          rightArmRef: { rotation: [-Math.PI/3, 0, -Math.PI/6] },
          bodyRef: { position: [0, 0, 0] }
        }
      },
      {
        time: 0.75,
        transforms: {
          bodyRef: { position: [0, 0.3, 0] }
        }
      },
      {
        time: 1.5,
        transforms: {
          bodyRef: { position: [0, 0, 0] }
        }
      }
    ]
  }
}

export function useCharacterAnimations(
  refs: AnimationRefs,
  currentAnimation: string
) {
  const mixerRef = useRef<AnimationMixer>(null)
  const clockRef = useRef<Clock>(new Clock())
  const actionsRef = useRef<Map<string, AnimationAction>>(new Map())
  const currentActionRef = useRef<AnimationAction | null>(null)

  // Create Three.js AnimationClips from our config
  const clips = useMemo(() => {
    const clips: AnimationClip[] = []

    Object.values(ANIMATION_CLIPS).forEach(config => {
      const tracks: KeyframeTrack[] = []

      // Create tracks for each animated property
      Object.keys(config.keyframes[0]?.transforms || {}).forEach(refName => {
        const refKey = refName as keyof AnimationRefs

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
              `${refName}.position`, times, positionValues
            ))
          }

          if (rotationValues.some((v, i) => i % 3 === 2 ? v !== 0 : v !== 0)) {
            tracks.push(new VectorKeyframeTrack(
              `${refName}.rotation`, times, rotationValues
            ))
          }
        }
      })

      clips.push(new AnimationClip(config.name, config.duration, tracks))
    })

    return clips
  }, [])

  // Initialize mixer and actions
  useEffect(() => {
    if (!refs.groupRef.current) return

    const mixer = new AnimationMixer(refs.groupRef.current)
    mixerRef.current = mixer

    // Create actions for all clips
    clips.forEach(clip => {
      const action = mixer.clipAction(clip)
      action.setLoop(
        ANIMATION_CLIPS[clip.name]?.loop ? LoopRepeat : LoopOnce,
        Infinity
      )
      actionsRef.current.set(clip.name, action)
    })

    return () => {
      mixer.stopAllAction()
      actionsRef.current.clear()
    }
  }, [clips, refs.groupRef])

  // Handle animation changes
  useEffect(() => {
    if (!mixerRef.current || !actionsRef.current.has(currentAnimation)) return

    const newAction = actionsRef.current.get(currentAnimation)!

    if (currentActionRef.current && currentActionRef.current !== newAction) {
      // Smooth transition between animations
      currentActionRef.current.fadeOut(0.3)
    }

    newAction.reset().fadeIn(0.3).play()
    currentActionRef.current = newAction
  }, [currentAnimation])

  // Update animations
  useFrame((state, delta) => {
    // Update animation mixer
    if (mixerRef.current) {
      mixerRef.current.update(delta)
    }
  })

  return {
    mixer: mixerRef.current,
    actions: actionsRef.current,
    addAnimation: (config: AnimationClipConfig) => {
      // Function to dynamically add new animations
      ANIMATION_CLIPS[config.name] = config
    }
  }
}
