"use client";

// BlockWeatherDriver.tsx
//
// Writes the shared block weather uniforms (`block-weather-uniforms.ts`)
// once a frame from the atmosphere frame — the wind the plants, leaves and
// banners sway in and how wet the blocks look. Mounted once by
// `BlocksRenderer`; renders nothing. Runs at the default priority, after
// `WorldAtmosphere` has advanced the frame.

import { useFrame } from "@react-three/fiber";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { atmosphereFrame } from "../../atmosphere/atmosphere-frame-instance";
import { advanceBlockWeatherUniforms, blockWeatherUniforms } from "./block-weather-uniforms";

function advance(): void {
  advanceBlockWeatherUniforms(atmosphereFrame, blockWeatherUniforms);
}

export default function BlockWeatherDriver(): null {
  useFrame((): void => {
    measurePerf("blocks.weather", advance);
  });
  return null;
}

export { BlockWeatherDriver };
