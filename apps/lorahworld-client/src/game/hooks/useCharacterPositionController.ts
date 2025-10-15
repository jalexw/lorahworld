"use client";

import { useFrame } from "@react-three/fiber";
import type { PlayerState } from "@/stores/usePlayerStore";
import type { RefObject } from "react";
import type { Group } from "three";

export interface IUseCharacterPositionControllerInputs {
  modelRef: RefObject<Group | null>;
  // Function to retrieve the current player state, to determine appropriate animation
  usePlayerState: () => PlayerState | null;
}

export default function useCharacterPositionController(
  opts: IUseCharacterPositionControllerInputs,
) {
  const { modelRef, usePlayerState } = opts;
  const playerState = usePlayerState();

  useFrame((state, delta: number) => {
    if (playerState && modelRef && modelRef.current) {
      const { position, velocity } = playerState;

      const positionThisFrame: [number, number, number] = [
        position[0],
        position[1],
        position[2],
      ];

      // Update position of player model
      modelRef.current.position.set(
        positionThisFrame[0],
        positionThisFrame[1],
        positionThisFrame[2],
      );
    }
  });
}
