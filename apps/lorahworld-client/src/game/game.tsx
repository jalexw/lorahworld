"use client";

import { Canvas } from "@react-three/fiber";
import type { ReactElement } from "react";
import Scene from "./scene";
import Camera from "./camera";
import HeadsUpDisplay, { GameMenuDialog } from "./hud";
import FrameProfilerProbe from "./perf/FrameProfilerProbe";
import PointLightPool from "./world/lights/PointLightPool";
import ShaderProgramRetainer from "./shaders/ShaderProgramRetainer";
import ShaderWarmup from "./shaders/ShaderWarmup";

function Game(): ReactElement {
  return (
    <main className="w-screen h-screen fixed left-0 right-0">
      <Canvas className="w-screen h-screen inset-0">
        {/* A fixed set of point lights lent to glowing things (see world/lights) */}
        <PointLightPool>
          <Scene />
          <Camera />
          {/* Shaders compile while loading, at every pool size (see shaders/) */}
          <ShaderWarmup />
        </PointLightPool>
        {/* Compiled shaders outlive the materials that come and go */}
        <ShaderProgramRetainer />
        {/* Frame timing for the performance overlay (F3) and debug reports */}
        <FrameProfilerProbe />
      </Canvas>
      <HeadsUpDisplay />
      <GameMenuDialog />
    </main>
  );
}

export { Game };
export default Game;
