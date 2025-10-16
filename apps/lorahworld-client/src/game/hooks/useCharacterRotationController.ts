"use client";

import { type RefObject, useCallback } from "react";
import type { Group } from "three";
import { useFrame } from "@react-three/fiber";
import useDebug from "@/hooks/useDebug";
import type { PlayerMovementsStoreItem } from "@/stores/usePlayerMovementsStore";
import useCharacterMovementReference from "@/game/hooks/useCharacterMovementReference";

export interface IUseCharacterRotationControllerInputs {
  modelRef: RefObject<Group | null>;
  username: string;
}

export default function useCharacterRotationController(
  opts: IUseCharacterRotationControllerInputs,
): void {
  const debug: boolean = useDebug();

  const calculateForwardDirection = useCallback(
    (movement: PlayerMovementsStoreItem): number | null => {
      const { velocity } = movement;
      const speed = Math.sqrt(velocity[0] ** 2 + velocity[2] ** 2);

      if (speed > 0.01) {
        const angle: number = Math.atan2(velocity[0], velocity[2]);
        return angle;
      } else {
        return null;
      }
    },
    [],
  );

  const movement = useCharacterMovementReference(opts.username);

  useFrame(() => {
    if (!movement.current || !opts.modelRef.current) return;

    const direction = calculateForwardDirection(movement.current);
    if (typeof direction === "number") {
      // Smoothly interpolate to the new direction
      const currentY = opts.modelRef.current.rotation.y;
      let delta = direction - currentY;

      // Ensure the shortest rotation direction
      if (delta > Math.PI) {
        delta -= 2 * Math.PI;
      } else if (delta < -Math.PI) {
        delta += 2 * Math.PI;
      }

      opts.modelRef.current.rotation.y += delta * 0.2; // Adjust the factor for speed of rotation
    }
  });
}
