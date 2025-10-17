"use client";

import { useFrame } from "@react-three/fiber";
import { type RefObject } from "react";
import type { Group } from "three";
import useServerTimeSync from "@/game/hooks/useServerTimeSync";
import type { TimeSyncEvent } from "@lorahworld/common/SocketEvents";
import type { PlayerMovementsStoreItem } from "@/stores/usePlayerMovementsStore";

export interface IUseCharacterPositionControllerInputs {
  modelRef: RefObject<Group | null>;
  movementRef: RefObject<PlayerMovementsStoreItem | null>;
}

export default function useCharacterPositionController(
  opts: IUseCharacterPositionControllerInputs,
) {
  const { modelRef, movementRef } = opts;

  const timeSync = useServerTimeSync();

  useFrame((state, delta: number) => {
    if (!modelRef || !modelRef.current) return;
    if (!movementRef.current) return;

    const { position, velocity, server_tick, server_timestamp } =
      movementRef.current;

    const timeElapsedMs: number = Date.now() - server_timestamp;
    const timeElapsedSecs: number = timeElapsedMs / 1000;
    const positionThisFrame: [number, number, number] = [
      position[0] + velocity[0] * timeElapsedSecs,
      position[1] + velocity[1] * timeElapsedSecs,
      position[2] + velocity[2] * timeElapsedSecs,
    ];

    // Update position of player model
    modelRef.current.position.set(
      positionThisFrame[0],
      positionThisFrame[1],
      positionThisFrame[2],
    );
  });
}
