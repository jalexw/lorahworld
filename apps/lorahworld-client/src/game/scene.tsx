"use client";

import type { ReactElement } from "react";
import { AmbientLight, DirectionalLight } from "three";
import { extend, useFrame } from "@react-three/fiber";
import WorldRenderer from "@/game/world/WorldRenderer";
import SinglePlayerRenderer from "./world/SinglePlayerRenderer";
import MultiPlayerRenderer from "./world/MultiPlayerRenderer";
import { useGameLoop } from "./hooks/useGameLoop";

extend({ AmbientLight, DirectionalLight });

function Scene(): ReactElement {
  useGameLoop();

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
      {/** Renders static objects in the world */}
      <WorldRenderer />
      {/** Renders the user's character */}
      <SinglePlayerRenderer />
      {/** Renders other characters */}
      <MultiPlayerRenderer />
    </>
  );
}

export default Scene;
