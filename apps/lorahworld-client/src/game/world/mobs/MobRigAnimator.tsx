"use client";

import type { RefObject } from "react";
import type { Group } from "three";
import { useCharacterAnimations } from "@/game/character/CharacterAnimations";
import useCharacterAnimationsController, {
  type ICharacterMovementSnapshot,
} from "@/game/hooks/useCharacterAnimationsController";

export interface MobRigAnimatorProps {
  /** The `CharacterModel` root the mob wears. */
  modelRef: RefObject<Group | null>;
  /** The mob's latest server snapshot, read from the frame loop. */
  movementRef: RefObject<ICharacterMovementSnapshot | null>;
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
}: MobRigAnimatorProps): null {
  const { actions } = useCharacterAnimations(modelRef);
  useCharacterAnimationsController({
    actions,
    movementRef,
    isLocalPlayer: false,
    physicsEngine: null,
  });
  return null;
}
