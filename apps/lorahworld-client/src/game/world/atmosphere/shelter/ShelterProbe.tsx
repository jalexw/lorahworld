"use client";

// ShelterProbe.tsx
//
// Whether the camera is under cover, written into the atmosphere frame's
// `sheltered` each frame for the rain, its sound and its splashes to stop
// under: a solid block over the camera's column within
// `SHELTER_REACH_CELLS` (a roof, a cave's ceiling — leaves let the rain
// through). Looked up again only when the camera moves into another cell
// or the loaded blocks change (a couple of map reads, see
// `solid-columns.ts`). Runs with the atmosphere frame, before anything
// reads it; mounted once by `WorldRenderer`; renders nothing.

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { worldToBlockCellCoordinate } from "@lorahworld/common/Blocks";
import { ATMOSPHERE_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import useBlocksStore from "@/stores/useBlocksStore";
import type { TBlockChunks } from "@/stores/block-chunks";
import { atmosphereFrame } from "../atmosphere-frame-instance";
import { loadedSolidColumnAt } from "./loaded-solid-columns";
import { SHELTER_CLEARANCE, isShelteredInColumn } from "./shelter-probe";

interface IProbedAt {
  chunks: TBlockChunks | null;
  x: number;
  y: number;
  z: number;
}

export default function ShelterProbe(): null {
  const probedRef = useRef<IProbedAt>({ chunks: null, x: NaN, y: NaN, z: NaN });

  useEffect(
    () => (): void => {
      atmosphereFrame.sheltered = false;
    },
    [],
  );

  useFrame(({ camera }): void => {
    const { x, y, z } = camera.position;
    const chunks: TBlockChunks = useBlocksStore.getState().block_chunks;
    const cell_x: number = worldToBlockCellCoordinate(x);
    // The answer changes where a cell's top passes the clearance over the camera
    const cell_y: number = worldToBlockCellCoordinate(y + SHELTER_CLEARANCE);
    const cell_z: number = worldToBlockCellCoordinate(z);
    const probed: IProbedAt = probedRef.current;
    if (probed.chunks === chunks && probed.x === cell_x && probed.y === cell_y && probed.z === cell_z) {
      return;
    }
    probed.chunks = chunks;
    probed.x = cell_x;
    probed.y = cell_y;
    probed.z = cell_z;
    atmosphereFrame.sheltered = measurePerf("atmosphere.shelter", (): boolean =>
      isShelteredInColumn(loadedSolidColumnAt(x, z), y),
    );
  }, ATMOSPHERE_FRAME_PRIORITY);

  return null;
}

export { ShelterProbe };
