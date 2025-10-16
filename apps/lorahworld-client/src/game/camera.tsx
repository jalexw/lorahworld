"use client";

import useControlledPlayer from "@/hooks/useControlledPlayer";
import { Degrees } from "@/lib/AngleMeasurements";
import { CameraSettings, defaultCameraSettings } from "@/lib/CameraSettings";
import type ControlledPlayer from "@/lib/ControlledPlayer";
import Position from "@/lib/Position";
import { PerspectiveCamera } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, type ReactElement } from "react";
import type { PerspectiveCamera as PerspectiveCameraThree } from "three";
import calculateCameraPosition from "@/lib/CameraPosition";
import useLocalPlayerPosition from "@/game/hooks/useLocalPlayerPosition";

const WORLD_ORIGIN = [0, 0, 0] as const satisfies [number, number, number];

function Camera(): ReactElement {
  const cameraRef = useRef<PerspectiveCameraThree>(null);
  const localPlayerPosition = useLocalPlayerPosition();
  const player = useControlledPlayer();
  const cameraSettings = useRef<CameraSettings>(defaultCameraSettings);

  useFrame(({ clock }) => {
    if (cameraRef.current) {
      const playerPosition: [number, number, number] = localPlayerPosition
        ? localPlayerPosition.position
        : WORLD_ORIGIN;
      const positionRelativeToPlayer: Position | null | undefined =
        calculateCameraPosition(
          new Position(playerPosition[0], playerPosition[1], playerPosition[2]),
          cameraSettings.current,
        );
      if (positionRelativeToPlayer) {
        const { x, y, z } = positionRelativeToPlayer;
        cameraRef.current.position.set(x, y, z);
        if (playerPosition) {
          cameraRef.current.lookAt(
            playerPosition[0],
            playerPosition[1],
            playerPosition[2],
          );
        }
      }
    }
  });

  return <PerspectiveCamera ref={cameraRef} makeDefault />;
}

export default Camera;
