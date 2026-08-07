"use client";

import { type RefObject } from "react";
import type { Group } from "three";
import { useFrame } from "@react-three/fiber";
import type { PlayerMovementsStoreItem } from "@/stores/usePlayerMovementsStore";
import type { IPhysicsEngine } from "@lorahworld/common/physics";
import { CHARACTER_TRANSFORM_FRAME_PRIORITY } from "@/game/frameLoopPriorities";

export interface IUseCharacterRotationControllerInputs {
  modelRef: RefObject<Group | null>;
  movementRef: RefObject<PlayerMovementsStoreItem | null>;
  playerId?: string;
  /**
   * When set for the locally-controlled player, the character faces its
   * predicted velocity instead of waiting on the next server broadcast.
   */
  isLocalPlayer?: boolean;
  physicsEngine?: IPhysicsEngine | null;
}

export default function useCharacterRotationController(
  opts: IUseCharacterRotationControllerInputs,
): void {
  useFrame((_state, frameDelta: number) => {
    if (!opts.modelRef.current) return;

    let velocity: readonly [number, number, number] | null =
      opts.movementRef.current?.velocity ?? null;
    if (
      opts.isLocalPlayer &&
      opts.physicsEngine &&
      opts.playerId &&
      opts.physicsEngine.hasPlayer(opts.playerId)
    ) {
      velocity = opts.physicsEngine.getVelocity(opts.playerId);
    }
    if (!velocity) return;

    const speed = Math.hypot(velocity[0], velocity[2]);
    if (speed <= 0.01) {
      // Not moving: keep facing the last direction of travel
      return;
    }
    const direction: number = Math.atan2(velocity[0], velocity[2]);

    // Smoothly interpolate to the new direction
    const currentY = opts.modelRef.current.rotation.y;
    let delta = direction - currentY;

    // Ensure the shortest rotation direction
    if (delta > Math.PI) {
      delta -= 2 * Math.PI;
    } else if (delta < -Math.PI) {
      delta += 2 * Math.PI;
    }

    // Framerate-independent smoothing (~20% of the way per 60Hz frame)
    const lerpFactor = 1 - Math.pow(0.8, frameDelta * 60);
    opts.modelRef.current.rotation.y += delta * lerpFactor;
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);
}
