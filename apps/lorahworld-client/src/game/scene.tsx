"use client";

import type { ReactElement } from "react";
import Character from "./character";
import ControlledPlayer from "@/lib/ControlledPlayer";
import useControlledPlayer from "@/hooks/useControlledPlayer";
import { AmbientLight, DirectionalLight } from "three";
import { extend, useFrame } from "@react-three/fiber";
import WorldRenderer from "@/world/WorldRenderer";

extend({ AmbientLight, DirectionalLight });

interface MeProps {
  character: ControlledPlayer;
}

function Me({ character }: MeProps): ReactElement {
  return (
    <>
      <Character
        ref={character.modelRef}
        config={character.appearance}
        animation="walking"
      />
    </>
  );
}

function Scene(): ReactElement {
  const player = useControlledPlayer();

  return (
    <>
      {player && <Me character={player} />}

      <ambientLight intensity={0.8} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
      <WorldRenderer />
    </>
  );
}

export default Scene;
