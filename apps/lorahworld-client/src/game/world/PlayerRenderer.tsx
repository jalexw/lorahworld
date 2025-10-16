"use client";

import type { ReactElement } from "react";
import CharacterModel from "@/game/character/CharacterModel";
import { useCharacterAnimations } from "@/game/character/CharacterAnimations";
import useCharacterAnimationsController from "@/game/hooks/useCharacterAnimationsController";
import useCharacterRotationController from "@/game/hooks/useCharacterRotationController";
import useCharacterPositionController from "@/game/hooks/useCharacterPositionController";
import type Player from "@/lib/Player";
import useCharacterMovementReference from "@/game/hooks/useCharacterMovementReference";

interface PlayerRendererProps {
  player: Player;
}

export default function PlayerRenderer({
  player,
}: PlayerRendererProps): ReactElement {
  const { modelRef, username, appearance } = player;

  const { actions } = useCharacterAnimations(modelRef);

  const movementRef = useCharacterMovementReference(username);

  useCharacterAnimationsController({
    actions,
    movementRef,
    username,
  });

  useCharacterRotationController({
    modelRef,
    movementRef,
  });

  useCharacterPositionController({
    modelRef,
    movementRef,
  });

  return <CharacterModel ref={modelRef} appearance={appearance} />;
}
