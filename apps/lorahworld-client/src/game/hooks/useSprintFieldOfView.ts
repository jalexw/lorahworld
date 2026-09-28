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
  bowDrawFieldOfView,
  easeTowards,
  sprintFieldOfView,
  sprintSpeedFraction,
} from "@/lib/CameraFieldOfView";
import useLocalPlayerBowStore from "@/stores/useLocalPlayerBowStore";
import {
  getBowStringPullFraction,
  getLocalBowDrawFraction,
} from "@/game/archery/bow-draw-state";

/**
 * Widens the game camera's field of view while the controlled player goes
 * faster than their normal top speed — a sprint, a sprint-jump — and eases
 * it back as they slow (see `lib/CameraFieldOfView.ts`). Reads the local
 * prediction's velocity, so the view opens the moment Shift goes down
 * rather than a round trip later, and stays put when a sprinter is held
 * still by a wall. A bow being drawn narrows it again as the string comes
 * back — a gentle aim zoom — and lets it go when the arrow flies.
 */
export default function useSprintFieldOfView(
  cameraRef: RefObject<PerspectiveCamera | null>,
  uid: string,
): void {
  const physicsEngine = usePhysicsEngine();
  // How far into a full sprint the view currently is, eased (0..1)
  const sprintFractionRef = useRef<number>(0);
  // How far back the local player's bowstring is, eased (0..1)
  const drawFractionRef = useRef<number>(0);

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

    const draw = useLocalPlayerBowStore.getState().draw;
    drawFractionRef.current = easeTowards(
      drawFractionRef.current,
      draw
        ? getBowStringPullFraction(getLocalBowDrawFraction(draw, performance.now()))
        : 0,
      delta,
      FIELD_OF_VIEW_EASE_SECONDS,
    );

    const fov: number = bowDrawFieldOfView(
      sprintFieldOfView(BASE_FIELD_OF_VIEW_DEGREES, sprintFractionRef.current),
      drawFractionRef.current,
    );
    // The projection matrix is only rebuilt when the view actually moves
    if (Math.abs(camera.fov - fov) > 1e-3) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }, CAMERA_FRAME_PRIORITY);
}
