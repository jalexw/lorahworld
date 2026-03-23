"use client";

import { useFrame } from "@react-three/fiber";
import { type RefObject } from "react";
import type { Group } from "three";
import type { PlayerMovementsStoreItem } from "@/stores/usePlayerMovementsStore";
import type { IPhysicsEngine } from "@lorahworld/common/physics";

export interface IUseCharacterPositionControllerInputs {
  modelRef: RefObject<Group | null>;
  movementRef: RefObject<PlayerMovementsStoreItem | null>;
  playerId: string;
  isLocalPlayer: boolean;
  physicsEngine: IPhysicsEngine | null;
}

export default function useCharacterPositionController(
  opts: IUseCharacterPositionControllerInputs,
) {
  const { modelRef, movementRef, playerId, isLocalPlayer, physicsEngine } = opts;

  useFrame((state, delta: number) => {
    if (!modelRef?.current || !movementRef.current) return;

    // Local player: read predicted position from physics engine
    if (isLocalPlayer && physicsEngine && physicsEngine.hasPlayer(playerId)) {
      const predicted = physicsEngine.getPosition(playerId);
      const current = modelRef.current.position;

      // Smoothly lerp to predicted position
      const lerpFactor = 1 - Math.pow(0.001, delta);
      current.x += (predicted[0] - current.x) * lerpFactor;
      current.y += (predicted[1] - current.y) * lerpFactor;
      current.z += (predicted[2] - current.z) * lerpFactor;
      return;
    }

    // Remote player: velocity extrapolation from store
    const { position, velocity, server_timestamp } = movementRef.current;

    const timeElapsedSecs = (Date.now() - server_timestamp) / 1000;
    const targetX = position[0] + velocity[0] * timeElapsedSecs;
    const targetY = position[1] + velocity[1] * timeElapsedSecs;
    const targetZ = position[2] + velocity[2] * timeElapsedSecs;

    const lerpFactor = 1 - Math.pow(0.001, delta);
    const current = modelRef.current.position;

    current.x += (targetX - current.x) * lerpFactor;
    current.y += (targetY - current.y) * lerpFactor;
    current.z += (targetZ - current.z) * lerpFactor;
  });
}
