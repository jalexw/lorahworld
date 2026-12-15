"use client";

// AdaptiveResolutionDriver.tsx
//
// Runs the "Auto" resolution (`adaptive-resolution.ts`) inside the game
// canvas: once the world is on screen, every new one-second window of the
// frame profiler is read (`resolution-sample.ts`) and the step it picks is
// written to `useAutoPixelRatioStore`, which the canvas's `dpr` follows
// (`useCanvasPixelRatio.ts`). Starts over at the full ratio whenever Auto
// is chosen again or the screen's pixel ratio changes. Idle at a fixed
// resolution, while loading and while the tab is hidden; counts each
// change as `resolution.changed`.

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGameLoadingStateRef } from "@/hooks/useGameLoadingState";
import useDevicePixelRatio from "@/hooks/useDevicePixelRatio";
import { countPerfEvent, getFrameProfiler } from "@/game/perf/frame-profiler-instance";
import type { IProfilerWindowSummary } from "@/game/perf/profiler-window";
import { autoPixelRatioSteps } from "@/lib/ResolutionScale";
import useAutoPixelRatioStore from "@/stores/useAutoPixelRatioStore";
import useGraphicsSettingsStore from "@/stores/useGraphicsSettingsStore";
import { AdaptiveResolution } from "./adaptive-resolution";
import { resolutionSampleOf } from "./resolution-sample";

export default function AdaptiveResolutionDriver(): null {
  const device: number = useDevicePixelRatio();
  const auto: boolean = useGraphicsSettingsStore((store) => store.resolutionScale === "auto");
  const loadingRef = useGameLoadingStateRef();
  const steps: number[] = useMemo(() => autoPixelRatioSteps(device), [device]);
  const controllerRef = useRef<AdaptiveResolution | null>(null);
  const seenRef = useRef<IProfilerWindowSummary | null>(null);

  useEffect(() => {
    controllerRef.current = auto ? new AdaptiveResolution(steps.length) : null;
    useAutoPixelRatioStore.getState().setRatio(null);
  }, [auto, steps]);

  useFrame((): void => {
    const controller = controllerRef.current;
    if (!controller || !loadingRef.current.worldView || document.hidden) {
      return;
    }
    const window = getFrameProfiler().lastWindow;
    if (!window || window === seenRef.current) {
      return;
    }
    seenRef.current = window;
    const ratio: number = steps[controller.observe(resolutionSampleOf(window))] ?? steps[0]!;
    const store = useAutoPixelRatioStore.getState();
    if ((store.ratio ?? steps[0]) !== ratio) {
      countPerfEvent("resolution.changed");
      store.setRatio(ratio);
    }
  });

  return null;
}
