"use client";

import { type RefObject, useEffect, useState } from "react";
import type { Group } from "three";
import { useFrame } from "@react-three/fiber";
import useDebug from "@/hooks/useDebug";
import type { PlayerMovementsStoreItem } from "@/stores/usePlayerMovementsStore";

export interface IUseCharacterRotationControllerInputs {
  modelRef: RefObject<Group | null>;
  // Function to retrieve the current player state, to determine appropriate animation
  usePlayerMovementState: () => PlayerMovementsStoreItem | null;
}

export default function useCharacterRotationController(
  opts: IUseCharacterRotationControllerInputs,
): void {
  const debug: boolean = useDebug();
  const playerState = opts.usePlayerMovementState();
  const [direction, setDirection] = useState<number | null>(null);

  useEffect(() => {
    if (!playerState) {
      if (debug) {
        console.warn("No player state available for rotation controller.");
      }
      return;
    }

    const { velocity } = playerState;
    const speed = Math.sqrt(velocity[0] ** 2 + velocity[2] ** 2);

    if (speed > 0.01) {
      const angle = Math.atan2(velocity[0], velocity[2]);
      setDirection(angle);
    } else {
      setDirection(null);
    }
  }, [playerState, debug]);

  useFrame(() => {
    if (!playerState || !opts.modelRef.current) return;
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
