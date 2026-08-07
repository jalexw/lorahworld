"use client";

import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import type { Group } from "three";
import type { PlayerMovementsStoreItem } from "@/stores/usePlayerMovementsStore";
import type { IPhysicsEngine } from "@lorahworld/common/physics";
import { shouldSnapCharacterToTarget } from "./characterPlacement";
import { CHARACTER_TRANSFORM_FRAME_PRIORITY } from "@/game/frameLoopPriorities";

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

  // Whether the model has ever been placed at an authoritative position.
  // Until then it sits at the group default origin, which is not a real
  // location — it must never be lerped from, only snapped away from.
  const placedRef = useRef<boolean>(false);

  // Runs ahead of the camera (which follows the model it writes here) so the
  // two never disagree about where the character is this frame.
  useFrame((state, delta: number) => {
    if (!modelRef?.current || !movementRef.current) return;

    let target: [number, number, number];
    let lerpBase: number;

    if (isLocalPlayer && physicsEngine && physicsEngine.hasPlayer(playerId)) {
      // Local player: read predicted position from physics engine
      target = physicsEngine.getPosition(playerId);
      lerpBase = 0.0001;
    } else {
      // Remote player (or local before prediction starts): velocity
      // extrapolation from the last server broadcast
      const { position, velocity, server_timestamp } = movementRef.current;
      const timeElapsedSecs = (Date.now() - server_timestamp) / 1000;
      target = [
        position[0] + velocity[0] * timeElapsedSecs,
        position[1] + velocity[1] * timeElapsedSecs,
        position[2] + velocity[2] * timeElapsedSecs,
      ];
      lerpBase = 0.01;
    }

    const current = modelRef.current.position;

    if (
      shouldSnapCharacterToTarget(
        placedRef.current,
        [current.x, current.y, current.z],
        target,
      )
    ) {
      current.set(target[0], target[1], target[2]);
      placedRef.current = true;
      return;
    }

    // Smoothly lerp to the target position
    const lerpFactor = 1 - Math.pow(lerpBase, delta);
    current.x += (target[0] - current.x) * lerpFactor;
    current.y += (target[1] - current.y) * lerpFactor;
    current.z += (target[2] - current.z) * lerpFactor;
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);
}
