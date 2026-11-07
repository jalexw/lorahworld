"use client";

// useCanvasPixelRatio.ts
//
// The pixel ratio the game canvas draws at, for its `dpr` prop: a fixed
// resolution setting's share of the screen's (capped) ratio, or, at
// "Auto", the step `AdaptiveResolutionDriver` has picked — the full ratio
// until it has picked one. See `lib/ResolutionScale.ts`.

import useDevicePixelRatio from "@/hooks/useDevicePixelRatio";
import { basePixelRatio, fixedPixelRatio } from "@/lib/ResolutionScale";
import useAutoPixelRatioStore from "@/stores/useAutoPixelRatioStore";
import useGraphicsSettingsStore from "@/stores/useGraphicsSettingsStore";

export default function useCanvasPixelRatio(): number {
  const device: number = useDevicePixelRatio();
  const scale = useGraphicsSettingsStore((store) => store.resolutionScale);
  const auto: number | null = useAutoPixelRatioStore((store) => store.ratio);
  if (scale === "auto") {
    return auto ?? basePixelRatio(device);
  }
  return fixedPixelRatio(scale, device);
}
