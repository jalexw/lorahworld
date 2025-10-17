"use client";

import useShouldRenderGridLinesStore from "@/stores/useShouldRenderGridLinesStore";
import { toRadians } from "@/lib/Radians";
import { Grid } from "@react-three/drei";
import { extend } from "@react-three/fiber";
import type { ReactElement } from "react";
import { Mesh, MeshStandardMaterial, PlaneGeometry } from "three";

export interface FloorProps {
  cornerOne: [x: number, y: number, z: number];
  cornerTwo: [x: number, y: number, z: number];
  color: string;
}

extend({ PlaneGeometry, Mesh, MeshStandardMaterial });

export default function Floor({
  cornerOne,
  cornerTwo,
  color,
}: FloorProps): ReactElement {
  const width: number = Math.abs(cornerOne[0] - cornerTwo[0]);
  const length: number = Math.abs(cornerOne[2] - cornerTwo[2]);

  const midpointX = (cornerOne[0] + cornerTwo[0]) / 2;
  const midpointZ = (cornerOne[2] + cornerTwo[2]) / 2;

  const { grid } = useShouldRenderGridLinesStore();

  return (
    <>
      <mesh
        position={[midpointX, 0, midpointZ]}
        rotation={[toRadians(-90), 0, 0]}
      >
        <planeGeometry args={[width, length]} />
        <meshStandardMaterial color={color} opacity={1} />
      </mesh>
      {grid && (
        <Grid
          cellSize={1.0}
          args={[width, length]}
          position={[midpointX, 0.01, midpointZ]}
        />
      )}
    </>
  );
}
