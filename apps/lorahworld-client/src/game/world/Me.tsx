"use client";

import type { ReactElement } from "react";
import CharacterModel from "@/game/character/CharacterModel";
import useControlledPlayer from "../hooks/useControlledPlayer";
import { useCharacterAnimations } from "@/game/character/CharacterAnimations";
import useCharacterAnimationsController from "@/game/hooks/useCharacterAnimationsController";
import useCharacterRotationController from "@/game/hooks/useCharacterRotationController";
import useCharacterPositionController from "@/game/hooks/useCharacterPositionController";
import useLocalPlayerPosition from "@/game/hooks/useLocalPlayerPosition";

interface MeProps {}

export default function Me({}: MeProps): ReactElement {
  const character = useControlledPlayer();

  const { actions } = useCharacterAnimations(character.modelRef);

  useCharacterAnimationsController({
    actions,
    usePlayerMovementState() {
      return useLocalPlayerPosition();
    },
  });

  useCharacterRotationController({
    modelRef: character.modelRef,
    username: character.username,
  });

  useCharacterPositionController({
    modelRef: character.modelRef,
    username: character.username,
  });

  return (
    <CharacterModel
      ref={character.modelRef}
      appearance={character.appearance}
    />
  );
}
