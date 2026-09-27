"use client";

import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import type { PerspectiveCamera } from "three";
import { WALK_SPEED } from "@lorahworld/common/physics";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";
import { CAMERA_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import {
  BASE_FIELD_OF_VIEW_DEGREES,
  FIELD_OF_VIEW_EASE_SECONDS,
  easeTowards,
  sprintFieldOfView,
  sprintSpeedFraction,
} from "@/lib/CameraFieldOfView";

/**
 * Widens the game camera's field of view while the controlled player goes
 * faster than their normal top speed — a sprint, a sprint-jump — and eases
 * it back as they slow (see `lib/CameraFieldOfView.ts`). Reads the local
 * prediction's velocity, so the view opens the moment Shift goes down
 * rather than a round trip later, and stays put when a sprinter is held
 * still by a wall.
 */
export default function useSprintFieldOfView(
  cameraRef: RefObject<PerspectiveCamera | null>,
  uid: string,
): void {
  const physicsEngine = usePhysicsEngine();
  // How far into a full sprint the view currently is, eased (0..1)
  const sprintFractionRef = useRef<number>(0);

  useFrame((_state, delta: number): void => {
    const camera = cameraRef.current;
    if (!camera) return;

    let target: number = 0;
    if (physicsEngine.hasPlayer(uid)) {
      const velocity = physicsEngine.getVelocity(uid);
      target = sprintSpeedFraction(
        Math.hypot(velocity[0], velocity[2]),
        WALK_SPEED * physicsEngine.getPlayerMovementSpeedMultiplier(uid),
      );
    }
    sprintFractionRef.current = easeTowards(
      sprintFractionRef.current,
      target,
      delta,
      FIELD_OF_VIEW_EASE_SECONDS,
    );

    const fov: number = sprintFieldOfView(
      BASE_FIELD_OF_VIEW_DEGREES,
      sprintFractionRef.current,
    );
    // The projection matrix is only rebuilt when the view actually moves
    if (Math.abs(camera.fov - fov) > 1e-3) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }, CAMERA_FRAME_PRIORITY);
}
