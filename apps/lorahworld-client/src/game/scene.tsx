"use client";

import type { ReactElement } from "react";
import { Sphere } from "@react-three/drei";
import { World } from "./world";
import Character from "./character";
import ControlledPlayer from "@/lib/ControlledPlayer";
import useControlledPlayer from "@/hooks/useControlledPlayer";
import { AmbientLight } from "three";
import { extend } from "@react-three/fiber";
import Position from "@/lib/Position";

extend({ AmbientLight })

export interface FloorProps {
  cornerOne: [x: number, y: number]
  cornerTwo: [x: number, y: number]
}

function Floor({ cornerOne, cornerTwo }: FloorProps): ReactElement {
  const floorLevel: number = World.origin.z;
  return (
    <mesh
      position={[
        (cornerOne[0] + cornerTwo[0]) / 2,
        (cornerOne[1] + cornerTwo[1]) / 2,
        floorLevel
      ]}
      scale={[
        Math.abs(cornerTwo[0] - cornerOne[0]),
        Math.abs(cornerTwo[1] - cornerOne[1]),
        1
      ]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <planeGeometry  />
      <meshStandardMaterial color={'green'} opacity={1} />
    </mesh>
  )
}

interface MeProps {
  character: ControlledPlayer;
}

function Me({ character }: MeProps): ReactElement {
  return (
    <>
      <Character
        config={character.appearance}
        animation="walking"
        useCharacterPosition={() => new Position(0, 0, 0)}
      />
    </>
  )
}

function Scene(): ReactElement {
  const player = useControlledPlayer();

  return (
    <>
      { player && <Me character={player} />}


      <ambientLight intensity={0.8} />
      <Floor cornerOne={[-10, -10]} cornerTwo={[10, 10]} />
    </>
  )
}

export default Scene;
