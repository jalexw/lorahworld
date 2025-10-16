"use client";

import { useFrame } from "@react-three/fiber";
import { useCallback, type RefObject } from "react";
import type { Group } from "three";
import {
  usePlayerMovementsStore,
  type PlayerMovementsStoreItem,
} from "@/stores/usePlayerMovementsStore";
import useCharacterMovementReference from "@/game/hooks/useCharacterMovementReference";

export interface IUseCharacterPositionControllerInputs {
  modelRef: RefObject<Group | null>;
  username: string;
}

export default function useCharacterPositionController(
  opts: IUseCharacterPositionControllerInputs,
) {
  const { modelRef } = opts;

  const movement = useCharacterMovementReference(opts.username);

  useFrame((state, delta: number) => {
    if (movement.current && modelRef && modelRef.current) {
      const { position, velocity, server_tick } = movement.current;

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
