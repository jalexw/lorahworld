"use client";

import useControlledPlayer from "@/hooks/useControlledPlayer";
import { Degrees } from "@/lib/AngleMeasurements";
import { CameraSettings } from "@/lib/CameraSettings";
import type ControlledPlayer from "@/lib/ControlledPlayer";
import Position from "@/lib/Position";
import { PerspectiveCamera } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, type ReactElement } from "react";
import type { PerspectiveCamera as PerspectiveCameraThree } from "three";

function Camera(): ReactElement {
  const cameraRef = useRef<PerspectiveCameraThree>(null);
  const player: ControlledPlayer | null = useControlledPlayer();

  const defaultCameraSettings: CameraSettings = {
    distance: 5,
    yAngle: 40
  }

  useFrame(({ clock }) => {
    if (cameraRef.current && player) {
      const playerPosition = player.position;
      const positionRelativeToPlayer: Position | null | undefined = player.calculateCameraPosition(defaultCameraSettings);
      if (positionRelativeToPlayer) {
        const { x, y, z } = positionRelativeToPlayer
        cameraRef.current.position.set(x, y, z)
        if (playerPosition) {
          cameraRef.current.lookAt(playerPosition.x, playerPosition.y, playerPosition.z)
        }
      }

    }
  })

  return (
    <PerspectiveCamera ref={cameraRef} makeDefault />
  )
}

export default Camera;
