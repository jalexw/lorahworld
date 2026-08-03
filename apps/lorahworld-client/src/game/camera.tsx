"use client";

import useControlledPlayer from "@/hooks/useControlledPlayer";
import { CameraSettings, defaultCameraSettings } from "@/lib/CameraSettings";
import Position from "@/lib/Position";
import { PerspectiveCamera } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, type ReactElement } from "react";
import type { PerspectiveCamera as PerspectiveCameraThree } from "three";
import calculateCameraPosition from "@/lib/CameraPosition";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";

const WORLD_ORIGIN = [0, 0, 0] as const satisfies [number, number, number];

function Camera(): ReactElement {
  const cameraRef = useRef<PerspectiveCameraThree>(null);
  const player = useControlledPlayer();
  const cameraSettings = useRef<CameraSettings>(defaultCameraSettings);

  useFrame(() => {
    if (cameraRef.current) {
      // Follow the rendered character mesh itself (smoothed, client
      // predicted) so the camera and character never move relative to each
      // other; before the model mounts, fall back to the last server state.
      const model = player.modelRef.current;
      let playerPosition: [number, number, number];
      if (model) {
        playerPosition = [
          model.position.x,
          model.position.y,
          model.position.z,
        ];
      } else {
        const serverMovement =
          usePlayerMovementsStore.getState().player_positions[player.uid];
        playerPosition = serverMovement ? serverMovement.position : WORLD_ORIGIN;
      }
      const positionRelativeToPlayer: Position | null | undefined =
        calculateCameraPosition(
          new Position(playerPosition[0], playerPosition[1], playerPosition[2]),
          cameraSettings.current,
        );
      if (positionRelativeToPlayer) {
        const { x, y, z } = positionRelativeToPlayer;
        cameraRef.current.position.set(x, y, z);
        cameraRef.current.lookAt(
          playerPosition[0],
          playerPosition[1],
          playerPosition[2],
        );
      }
    }
  });

  return <PerspectiveCamera ref={cameraRef} makeDefault />;
}

export default Camera;
