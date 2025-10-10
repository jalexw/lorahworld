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
import usePlayerStore from "@/stores/usePlayerStore";
import calculateCameraPosition from "@/lib/CameraPosition";

function Camera(): ReactElement {
  const cameraRef = useRef<PerspectiveCameraThree>(null);
  const { localPlayer } = usePlayerStore();
  const player = useControlledPlayer();
  const cameraSettings = useRef<CameraSettings>(defaultCameraSettings);

  useFrame(({ clock }) => {
    if (cameraRef.current && localPlayer) {
      const playerPosition: [number, number, number] = localPlayer.position;
      const positionRelativeToPlayer: Position | null | undefined = calculateCameraPosition(
        new Position(playerPosition[0], playerPosition[1], playerPosition[2]),
        cameraSettings.current
      )
      if (positionRelativeToPlayer) {
        const { x, y, z } = positionRelativeToPlayer
        cameraRef.current.position.set(x, y, z)
        if (playerPosition) {
          cameraRef.current.lookAt(playerPosition[0], playerPosition[1], playerPosition[2])
        }
      }

    }
  })

  return (
    <PerspectiveCamera ref={cameraRef} makeDefault />
  )
}

export default Camera;
