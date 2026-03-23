"use client";

import { useFrame } from "@react-three/fiber";
import { type RefObject } from "react";
import type { Group } from "three";
import type { PlayerMovementsStoreItem } from "@/stores/usePlayerMovementsStore";

export interface IUseCharacterPositionControllerInputs {
  modelRef: RefObject<Group | null>;
  movementRef: RefObject<PlayerMovementsStoreItem | null>;
}

export default function useCharacterPositionController(
  opts: IUseCharacterPositionControllerInputs,
) {
  const { modelRef, movementRef } = opts;

  useFrame((state, delta: number) => {
    if (!modelRef?.current || !movementRef.current) return;

    const { position, velocity, server_timestamp } = movementRef.current;

    // Calculate predicted target position based on velocity extrapolation
    const timeElapsedSecs = (Date.now() - server_timestamp) / 1000;
    const targetX = position[0] + velocity[0] * timeElapsedSecs;
    const targetY = position[1] + velocity[1] * timeElapsedSecs;
    const targetZ = position[2] + velocity[2] * timeElapsedSecs;

    // Lerp current position toward target for smooth movement
    // Using exponential smoothing for frame-rate independence
    const lerpFactor = 1 - Math.pow(0.001, delta);
    const current = modelRef.current.position;

    current.x += (targetX - current.x) * lerpFactor;
    current.y += (targetY - current.y) * lerpFactor;
    current.z += (targetZ - current.z) * lerpFactor;
  });
}
