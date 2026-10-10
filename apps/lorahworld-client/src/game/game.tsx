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
    // touch-none / select-none / overscroll-none: on a touch screen every
    // touch is the game's — no panning, pinch zoom, pull-to-refresh, text
    // selection or long-press callout over the canvas and the HUD (the
    // dialogs are portaled outside and keep scrolling).
    <main className="w-screen h-screen fixed left-0 right-0 touch-none select-none overscroll-none [-webkit-touch-callout:none] [-webkit-tap-highlight-color:transparent]">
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
