"use client";

import { ReactElement, useEffect, useRef } from "react";
import CharacterModel from "@/game/character/CharacterModel";
import useControlledPlayer from "../hooks/useControlledPlayer";
import { useCharacterAnimations } from "@/game/character/CharacterAnimations";
import { useFrame } from "@react-three/fiber";
import usePlayerStore, { type PlayerState } from "@/stores/usePlayerStore";
import useCharacterAnimationsController from "@/game/hooks/useCharacterAnimationsController";
import useCharacterRotationController from "@/game/hooks/useCharacterRotationController";
import useCharacterPositionController from "@/game/hooks/useCharacterPositionController";

interface MeProps {
}

export default function Me({}: MeProps): ReactElement {
  const character = useControlledPlayer();

  const { localPlayer } = usePlayerStore();

  const { actions } = useCharacterAnimations(character.modelRef);

  useCharacterAnimationsController({
    actions,
    usePlayerState: (): PlayerState | null => localPlayer
  });

  useCharacterRotationController({
    modelRef: character.modelRef,
    usePlayerState: (): PlayerState | null => localPlayer
  });

  useCharacterPositionController({
    modelRef: character.modelRef,
    usePlayerState: (): PlayerState | null => localPlayer
  })

  return (
    <CharacterModel
      ref={character.modelRef}
      appearance={character.appearance}
    />
  )
}