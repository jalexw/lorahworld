"use client";

import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import type { Group } from "three";
import type { PlayerMovementsStoreItem } from "@/stores/usePlayerMovementsStore";
import type { IPhysicsEngine } from "@lorahworld/common/physics";
import { shouldSnapCharacterToTarget } from "./characterPlacement";
import {
  advanceStepSmoothing,
  INITIAL_STEP_SMOOTHING,
  type IStepSmoothing,
} from "./step-smoothing";
import { CHARACTER_TRANSFORM_FRAME_PRIORITY } from "@/game/frameLoopPriorities";

/**
 * How far past its last broadcast a remote player is carried on by their
 * velocity. Bounded so a stalled stream (or a paused tab) parks them near
 * their last known spot instead of sliding them off into the distance.
 */
const MAX_REMOTE_EXTRAPOLATION_SECONDS = 0.25;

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
  // The local player's eased steps up and down stairs (see step-smoothing)
  const stepSmoothingRef = useRef<IStepSmoothing>(INITIAL_STEP_SMOOTHING);

  // Runs ahead of the camera (which follows the model it writes here) so the
  // two never disagree about where the character is this frame.
  useFrame((state, delta: number) => {
    if (!modelRef?.current || !movementRef.current) return;

    let target: [number, number, number];
    const current = modelRef.current.position;

    if (isLocalPlayer && physicsEngine && physicsEngine.hasPlayer(playerId)) {
      // Local player: the prediction engine's render position is already
      // smooth — interpolated between its last two fixed steps and gliding
      // through server corrections — so it is applied as is, but for the
      // snap of stepping onto a stair or a ledge, eased away here (the
      // camera follows the model, so the view rises smoothly too). Any other
      // smoothing would only add lag between the keys and the character.
      target = physicsEngine.getRenderPosition(playerId);
      const grounded: boolean = physicsEngine.getVelocity(playerId)[1] === 0;
      const smoothing: IStepSmoothing = advanceStepSmoothing(
        stepSmoothingRef.current,
        target[1],
        grounded,
        delta,
      );
      stepSmoothingRef.current = smoothing;
      current.set(target[0], target[1] + smoothing.offset, target[2]);
      placedRef.current = true;
      return;
    }
    stepSmoothingRef.current = INITIAL_STEP_SMOOTHING;

    // Remote player (or local before prediction starts): velocity
    // extrapolation from the last server broadcast, timed from when this
    // client received it (the server's clock may not agree with ours)
    const { position, velocity, received_at_ms } = movementRef.current;
    const timeElapsedSecs = Math.min(
      Math.max((Date.now() - received_at_ms) / 1000, 0),
      MAX_REMOTE_EXTRAPOLATION_SECONDS,
    );
    target = [
      position[0] + velocity[0] * timeElapsedSecs,
      position[1] + velocity[1] * timeElapsedSecs,
      position[2] + velocity[2] * timeElapsedSecs,
    ];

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
    const lerpFactor = 1 - Math.pow(0.01, delta);
    current.x += (target[0] - current.x) * lerpFactor;
    current.y += (target[1] - current.y) * lerpFactor;
    current.z += (target[2] - current.z) * lerpFactor;
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);
}
