"use client";
// useCharacterAnimations.ts
// Must be rendered within a character clips store provider!

import { useRef, useEffect, useMemo, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import useCharacterClipsStore from './useCharacterClipsStore';
import CharacterAnimationMixer from './CharacterAnimationMixer';
import CharacterAnimationActions from './CharacterAnimationActions';
import useDebug from '@/hooks/useDebug';

export interface IUseCharacterAnimationsOutput<TClipNames extends string> {
  mixer: RefObject<CharacterAnimationMixer | null>;
  actions: RefObject<CharacterAnimationActions<TClipNames> | null>;
}

export function useCharacterAnimations<TClipNames extends string>(
  characterRef: RefObject<Group | null>
): IUseCharacterAnimationsOutput<TClipNames> {
  const debug: boolean = useDebug();

  const mixerRef = useRef<CharacterAnimationMixer>(null);
  const actionsRef = useRef<CharacterAnimationActions<TClipNames>>(null);

  // Create Three.js AnimationClips from our config
  const clips = useCharacterClipsStore<TClipNames>();

  // Initialize mixer and actions
  useEffect(() => {
    if (!characterRef.current) {
      if (debug) {
        console.warn("[useCharacterAnimations] Character model ref not ready / is null!");
      }
      return;
    }

    const mixer = new CharacterAnimationMixer(characterRef.current);
    mixerRef.current = mixer

    // Create actions for all clips
    const actions = new CharacterAnimationActions<TClipNames>(mixerRef.current, clips);
    actionsRef.current = actions;

    if (debug) {
      console.groupCollapsed("[useCharacterAnimations] Animation handlers initialized!");
      console.log(mixer);
      console.log(actions);
      console.groupEnd();
    }

    return (): void => {
      mixerRef.current?.stopAllAction();
      actionsRef.current = null;
      mixerRef.current = null;
    }
  }, [clips, characterRef, debug])

  // Update animations
  useFrame((state, delta) => {
    // Update animation mixer
    if (mixerRef.current) {
      mixerRef.current.update(delta)
    }
  })

  return {
    mixer: mixerRef,
    actions: actionsRef
  }
}

export default useCharacterAnimations;
