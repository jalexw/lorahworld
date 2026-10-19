"use client";

import type { RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { useCharacterAnimations } from "@/game/character/CharacterAnimations";
import { CHARACTER_TRANSFORM_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import useCharacterAnimationsController, {
  type ICharacterMovementSnapshot,
} from "@/game/hooks/useCharacterAnimationsController";
import type { TRigStyledAppearance } from "@lorahworld/common/player";

export interface MobRigAnimatorProps {
  /** The `CharacterModel` root the mob wears. */
  modelRef: RefObject<Group | null>;
  /** The mob's latest server snapshot, read from the frame loop. */
  movementRef: RefObject<ICharacterMovementSnapshot | null>;
  /** The mob's appearance, so the clips built for its rig style play. */
  appearance?: TRigStyledAppearance;
  /**
   * For a mob holding an item: written every frame with the animation's
   * share of clips that keep the carry pose (see `CharacterModel`'s prop
   * of the same name), so the item rides the arm the way a player's does.
   */
  heldItemCarryWeightRef?: RefObject<number>;
}

/**
 * Drives a mob that wears the character rig through the same movement clips
 * remote players use (idle, walking, running, picked from its velocity).
 * Mount it as a sibling right after the rig's `CharacterModel`, and only
 * where the character animation clips store is provided (the game scene) —
 * the wiki's previews leave it out and show the rig at rest.
 */
export default function MobRigAnimator({
  modelRef,
  movementRef,
  appearance,
  heldItemCarryWeightRef,
}: MobRigAnimatorProps): null {
  const { actions, heldItemCarryWeight } = useCharacterAnimations(
    modelRef,
    appearance,
  );
  useCharacterAnimationsController({
    actions,
    movementRef,
    isLocalPlayer: false,
    physicsEngine: null,
  });
  // Right after the mixer (same priority, called after it), so the arm's
  // carry pose reads this frame's weight
  useFrame((): void => {
    if (heldItemCarryWeightRef) {
      heldItemCarryWeightRef.current = heldItemCarryWeight.current;
    }
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);
  return null;
}
