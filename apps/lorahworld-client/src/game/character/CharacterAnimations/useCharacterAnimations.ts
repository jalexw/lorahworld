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
import { CHARACTER_TRANSFORM_FRAME_PRIORITY } from '@/game/frameLoopPriorities';
import {
  resolveRigStyleId,
  type RigStyleId,
  type TRigStyledAppearance,
} from '@lorahworld/common/player';

export interface IUseCharacterAnimationsOutput<TClipNames extends string> {
  mixer: RefObject<CharacterAnimationMixer | null>;
  actions: RefObject<CharacterAnimationActions<TClipNames> | null>;
  /**
   * The mixer's share of clips that keep the held item's carry pose this
   * frame (see `CharacterAnimationActions.getHeldItemCarryWeight`), updated
   * right after the mixer. Hand it to `CharacterModel` so the weapon arm
   * drops the carry pose for swings, casts and jumps.
   */
  heldItemCarryWeight: RefObject<number>;
}

/**
 * @param appearance - the animated character's appearance: the clips built
 *   for its rig style are the ones played (absent = the classic rig).
 */
export function useCharacterAnimations<TClipNames extends string>(
  characterRef: RefObject<Group | null>,
  appearance?: TRigStyledAppearance,
): IUseCharacterAnimationsOutput<TClipNames> {
  const debug: boolean = useDebug();
  const rigStyle: RigStyleId = resolveRigStyleId(appearance);

  const mixerRef = useRef<CharacterAnimationMixer>(null);
  const actionsRef = useRef<CharacterAnimationActions<TClipNames>>(null);
  const heldItemCarryWeightRef = useRef<number>(1);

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
    const actions = new CharacterAnimationActions<TClipNames>(mixerRef.current, clips, rigStyle);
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
  }, [clips, characterRef, debug, rigStyle])

  // Update animations — with the character transforms, so anything posing
  // the rig on top of the clips (the held item's carry pose, a skirt
  // following the legs) reads this frame's pose rather than the last one's
  useFrame((state, delta) => {
    // Update animation mixer
    if (mixerRef.current) {
      mixerRef.current.update(delta)
    }
    // With the fade weights fresh, report how much of the blend keeps the
    // held item carry pose (everything, while no actions exist yet)
    heldItemCarryWeightRef.current =
      actionsRef.current?.getHeldItemCarryWeight() ?? 1;
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY)

  return {
    mixer: mixerRef,
    actions: actionsRef,
    heldItemCarryWeight: heldItemCarryWeightRef,
  }
}

export default useCharacterAnimations;
