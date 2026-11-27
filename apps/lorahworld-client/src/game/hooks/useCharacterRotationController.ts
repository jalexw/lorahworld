"use client";

import { useRef, type RefObject } from "react";
import type { Group } from "three";
import { useFrame } from "@react-three/fiber";
import type { PlayerMovementsStoreItem } from "@/stores/usePlayerMovementsStore";
import type { IPhysicsEngine } from "@lorahworld/common/physics";
import { CHARACTER_TRANSFORM_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useLocalPlayerBowStore from "@/stores/useLocalPlayerBowStore";
import { getBowAimWeight } from "@/game/archery/bow-draw-state";
import { readEmoteFacing } from "@/game/emotes/active-emote";
import { pickCharacterFacing } from "@/game/character/character-facing";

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
  // Whether this character has been pointed anywhere yet. The model mounts
  // facing +z, which is not where the camera is: the very first heading is
  // snapped to rather than turned to, so the character does not spin on the
  // spot as they fade in at their spawn.
  const orientedRef = useRef<boolean>(false);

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
    // On the move, the way they go; standing still, the way their emote is
    // acted out in, else (the local player) where the camera aims — anyone
    // else keeps facing as they were (see character-facing.ts)
    const isLocalPlayer: boolean = opts.isLocalPlayer === true;
    const direction: number | null = pickCharacterFacing({
      velocity,
      camera_yaw: isLocalPlayer ? useCameraOrientationStore.getState().yaw : null,
      aiming_bow:
        isLocalPlayer &&
        getBowAimWeight(useLocalPlayerBowStore.getState(), performance.now()) > 0,
      emote_facing_yaw:
        opts.playerId !== undefined ? readEmoteFacing(opts.playerId) : null,
    });
    if (direction === null) return;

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
    const lerpFactor = orientedRef.current
      ? 1 - Math.pow(0.8, frameDelta * 60)
      : 1;
    orientedRef.current = true;
    opts.modelRef.current.rotation.y += delta * lerpFactor;
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);
}
