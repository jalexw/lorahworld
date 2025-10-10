"use client";

import { RefObject, useEffect, useState } from "react";
import type { Group } from "three";
import type { PlayerState } from "@/stores/usePlayerStore";
import { useFrame } from "@react-three/fiber";
import useDebug from "@/hooks/useDebug";

export interface IUseCharacterRotationControllerInputs {
  modelRef: RefObject<Group | null>;
  // Function to retrieve the current player state, to determine appropriate animation
  usePlayerState: () => PlayerState | null
}

export default function useCharacterRotationController(opts: IUseCharacterRotationControllerInputs): void {
  const debug: boolean = useDebug();
  const { modelRef, usePlayerState } = opts;
  const playerState = usePlayerState();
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
  }, [playerState, debug])

  useFrame(() => {
    if (!playerState || !modelRef.current) return;
    if (typeof direction === "number") {
      // Smoothly interpolate to the new direction
      const currentY = modelRef.current.rotation.y;
      let delta = direction - currentY;

      // Ensure the shortest rotation direction
      if (delta > Math.PI) {
        delta -= 2 * Math.PI;
      } else if (delta < -Math.PI) {
        delta += 2 * Math.PI;
      }
      
      modelRef.current.rotation.y += delta * 0.2; // Adjust the factor for speed of rotation
    }

  })
}