"use client";

import { useFrame } from "@react-three/fiber";
import { type RefObject } from "react";
import type { Group } from "three";
import useCharacterMovementReference from "@/game/hooks/useCharacterMovementReference";
import useServerTimeSync from "@/game/hooks/useServerTimeSync";
import type { TimeSyncEvent } from "@lorahworld/common/SocketEvents";
import type { PlayerMovementsStoreItem } from "@/stores/usePlayerMovementsStore";

export interface IUseCharacterPositionControllerInputs {
  modelRef: RefObject<Group | null>;
  username: string;
}

function timePassed(
  lastMovement: PlayerMovementsStoreItem,
  latestSync: TimeSyncEvent,
) {
  const lastTick: number = lastMovement.server_tick;
  const latestSyncTick = lastMovement.server_tick;
  if (lastMovement.server_tick === latestSync.serverTick) {
    return;
  }
}

export default function useCharacterPositionController(
  opts: IUseCharacterPositionControllerInputs,
) {
  const { modelRef } = opts;

  const movement = useCharacterMovementReference(opts.username);

  const timeSync = useServerTimeSync();

  useFrame((state, delta: number) => {
    if (!modelRef || !modelRef.current) return;
    if (!movement.current) return;

    const latestSync: TimeSyncEvent | null =
      timeSync.current?.getLatestEvent() ?? null;

    const { position, velocity, server_tick } = movement.current;

    let positionThisFrame: [number, number, number];
    if (!latestSync) {
      positionThisFrame = [position[0], position[1], position[2]];
    } else {
      if (latestSync.serverTick === server_tick) {
        const timeElapsedMs: number = Date.now() - latestSync.serverTime;
        const timeElapsedSecs: number = timeElapsedMs / 1000;
        positionThisFrame = [
          position[0] + velocity[0] * timeElapsedSecs,
          position[1] + velocity[1] * timeElapsedSecs,
          position[2] + velocity[2] * timeElapsedSecs,
        ];
      } else {
        positionThisFrame = [position[0], position[1], position[2]];
      }
    }

    // Update position of player model
    modelRef.current.position.set(
      positionThisFrame[0],
      positionThisFrame[1],
      positionThisFrame[2],
    );
  });
}
