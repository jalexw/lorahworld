"use client";

import { ReactElement, useEffect, useRef } from "react";
import CharacterModel from "@/game/character/CharacterModel";
import useControlledPlayer from "../hooks/useControlledPlayer";
import { useCharacterAnimations } from "@/game/character/CharacterAnimations";
import { useFrame } from "@react-three/fiber";
import usePlayerStore from "@/stores/usePlayerStore";

interface MeProps {
}

export default function Me({}: MeProps): ReactElement {
  const character = useControlledPlayer();

  const { localPlayer } = usePlayerStore();

  const { actions } = useCharacterAnimations(character.modelRef);
  const activeAnimation = useRef<string>(localPlayer?.currentAnimation || "idle")

  useEffect(() => {
    if (actions.current && localPlayer?.currentAnimation) {
      if (activeAnimation.current === localPlayer.currentAnimation) return;
      actions.current.getAction(localPlayer?.currentAnimation).reset()
      actions.current.getAction(localPlayer?.currentAnimation).play()
      actions.current.entries().forEach(([action_id, action]) => {
        if (action_id !== localPlayer?.currentAnimation) {
          action.fadeOut(0.15)
        }
      })
    }
    
  }, [localPlayer?.currentAnimation])

  useFrame(() => {
    if (localPlayer && character.modelRef && character.modelRef.current) {
      const { position, velocity } = localPlayer;
      
      // Update position of player model
      character.modelRef.current.position.set(position[0], position[1], position[2]);

      // If velocity is non-zero, rotate the model to face the direction of movement
      const speed = Math.sqrt(velocity[0] ** 2 + velocity[2] ** 2);
      if (speed > 0.01) {
        const angle = Math.atan2(velocity[0], velocity[2]);
        character.modelRef.current.rotation.y = angle;
      }
    }
  })

  return (
    <CharacterModel
      ref={character.modelRef}
      appearance={character.appearance}
    />
  )
}