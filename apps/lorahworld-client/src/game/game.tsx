"use client";

import { Canvas } from "@react-three/fiber";
import type { ReactElement } from "react";
import Scene from "./scene";
import Camera from "./camera";
import HeadsUpDisplay, { GameMenuDialog } from "./hud";

function Game(): ReactElement {
  return (
    <main className="w-screen h-screen fixed left-0 right-0">
      <Canvas className="w-screen h-screen inset-0">
        <Scene />
        <Camera />
      </Canvas>
      <HeadsUpDisplay />
      <GameMenuDialog />
    </main>
  );
}

export { Game };
export default Game;
