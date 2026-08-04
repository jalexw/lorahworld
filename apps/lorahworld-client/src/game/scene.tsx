"use client";

import type { ReactElement } from "react";
import { AmbientLight, DirectionalLight } from "three";
import { extend } from "@react-three/fiber";
import WorldRenderer from "@/game/world/WorldRenderer";
import SinglePlayerRenderer from "./world/SinglePlayerRenderer";
import MultiPlayerRenderer from "./world/MultiPlayerRenderer";
import DayNightCycle from "./world/DayNightCycle";
import { useGameLoop } from "./hooks/useGameLoop";

extend({ AmbientLight, DirectionalLight });

function Scene(): ReactElement {
  useGameLoop();

  return (
    <>
      {/** Sky color + world lighting, following the world's day/night cycle */}
      <DayNightCycle />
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
