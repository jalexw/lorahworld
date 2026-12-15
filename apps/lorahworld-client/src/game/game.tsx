"use client";

import { Canvas } from "@react-three/fiber";
import { memo, useCallback, useRef, type ReactElement } from "react";
import Scene from "./scene";
import Camera from "./camera";
import HeadsUpDisplay, { GameMenuDialog } from "./hud";
import FrameProfilerProbe from "./perf/FrameProfilerProbe";
import PointLightPool from "./world/lights/PointLightPool";
import ShaderProgramRetainer from "./shaders/ShaderProgramRetainer";
import ShaderWarmupController from "./shaders/ShaderWarmupController";
import WorldViewProbe from "./world-view/WorldViewProbe";
import WorldArrivalDirector from "./world-arrival/WorldArrivalDirector";
import useAppliedShadowsStore from "@/stores/useAppliedShadowsStore";
import AdaptiveResolutionDriver from "./resolution/AdaptiveResolutionDriver";
import useCanvasPixelRatio from "./resolution/useCanvasPixelRatio";
import { createGameCanvasRenderer } from "./game-canvas-renderer";
import BloomEffect from "./bloom/BloomEffect";

// None of these takes props, so none has to follow the game re-rendering —
// as it does when the Auto resolution steps the canvas's pixel ratio or the
// shadows are switched: re-rendering the scene re-renders every character,
// mob and NPC in the world, and the HUD every dialog
const WorldScene = memo(Scene);
const SceneCamera = memo(Camera);
const Hud = memo(HeadsUpDisplay);
const GameMenu = memo(GameMenuDialog);

function Game(): ReactElement {
  // The loading screen stays over the view until the warm-up is done too
  const shadersWarmedRef = useRef<boolean>(false);
  const onShadersWarmed = useCallback((): void => {
    shadersWarmedRef.current = true;
  }, []);
  // Whether the scene draws shadows (PCF soft) — switched inside the canvas
  // once the shaders for the choice are compiled (shaders/ShaderWarmupController);
  // the prop only keeps react-three-fiber from switching them back
  const shadows: boolean = useAppliedShadowsStore((store) => store.applied);
  // How many pixels it draws: the Resolution setting, or the Auto pick (see resolution/)
  const dpr: number = useCanvasPixelRatio();

  return (
    // touch-none / select-none / overscroll-none: on a touch screen every
    // touch is the game's — no panning, pinch zoom, pull-to-refresh, text
    // selection or long-press callout over the canvas and the HUD (the
    // dialogs are portaled outside and keep scrolling).
    <main className="w-screen h-screen fixed left-0 right-0 touch-none select-none overscroll-none [-webkit-touch-callout:none] [-webkit-tap-highlight-color:transparent]">
      <Canvas className="w-screen h-screen inset-0" shadows={shadows} dpr={dpr} gl={createGameCanvasRenderer}>
        {/* A fixed set of point lights lent to glowing things (see world/lights) */}
        <PointLightPool>
          <WorldScene />
          <SceneCamera />
          {/* Shaders compile while loading, at every pool size, and again
              for a new shadow setting before it switches (see shaders/) */}
          <ShaderWarmupController onDone={onShadersWarmed} />
        </PointLightPool>
        {/* Lifts the loading screen once the world is drawn (see world-view/) */}
        <WorldViewProbe shadersWarmedRef={shadersWarmedRef} />
        {/* Compiled shaders outlive the materials that come and go */}
        <ShaderProgramRetainer />
        {/* Frame timing for the performance overlay (F3) and debug reports */}
        <FrameProfilerProbe />
        {/* The Auto resolution, read from that timing */}
        <AdaptiveResolutionDriver />
        {/* Bright things glowing, drawn over the finished frame (Graphics → Bloom) */}
        <BloomEffect />
      </Canvas>
      <Hud />
      <GameMenu />
      {/* The swoop, mist and iris arriving in the world (see world-arrival/) */}
      <WorldArrivalDirector />
    </main>
  );
}

export { Game };
export default Game;
