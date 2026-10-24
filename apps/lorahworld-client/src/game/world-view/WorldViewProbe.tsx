"use client";

// WorldViewProbe.tsx
//
// Watches, from inside the game canvas, for the world to be drawn
// (`world-view-readiness.ts`) and then sets the `worldView` loading flag:
// the play page keeps the loading screen over the game view until then, and
// fades it out after (`app/(authenticated)/game/play/GameReadyGate.tsx`).
// The flag lives exactly as long as the view: it is cleared again when the
// view unmounts — a world swap's remount, leaving to the lobby — so the next
// view waits for its own world.

import { useEffect, useRef, useState, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";
import { terrainRegionRebuilds } from "@/game/world/terrain/regions/region-rebuild-queue";
import { WorldViewReadiness } from "./world-view-readiness";

interface IWorldViewProbeProps {
  /** Set once the shader warm-up has finished. */
  shadersWarmedRef: RefObject<boolean>;
}

export default function WorldViewProbe({ shadersWarmedRef }: IWorldViewProbeProps): null {
  const dispatchLoading = useGameLoadingStateDispatch();
  const [readiness] = useState(() => new WorldViewReadiness());
  // The queue outlives the view; count only the regions merged for this one
  const [rebuiltBefore] = useState<number>(() => terrainRegionRebuilds.rebuilt);
  const shownRef = useRef<boolean>(false);

  useFrame((_, delta: number): void => {
    if (shownRef.current) {
      return;
    }
    const show: boolean = readiness.frame(
      {
        regions_built: terrainRegionRebuilds.rebuilt - rebuiltBefore,
        regions_waiting: terrainRegionRebuilds.size,
        shaders_warmed: shadersWarmedRef.current,
      },
      delta * 1000,
    );
    if (show) {
      shownRef.current = true;
      dispatchLoading((state) => (state.worldView ? state : { ...state, worldView: true }));
    }
  });

  useEffect(
    () => (): void =>
      dispatchLoading((state) => (state.worldView ? { ...state, worldView: false } : state)),
    [dispatchLoading],
  );

  return null;
}
