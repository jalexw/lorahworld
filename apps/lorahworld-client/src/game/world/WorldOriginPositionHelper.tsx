"use client";
// WorldOriginPositionHelper.tsx
//
// Renders a red point to indicate where the world origin is

import { Sphere } from "@react-three/drei";
import { ReactElement } from "react";
import World from "./world";
import { extend } from "@react-three/fiber";
import { Mesh, MeshStandardMaterial, SphereGeometry } from "three";

extend({
  SphereGeometry,
  Mesh,
  MeshStandardMaterial,
});

export default function WorldOriginPositionHelper(): ReactElement {
  const origin = World.origin;
  return (
    <mesh position={[origin.x, origin.y, origin.z]}>
      <sphereGeometry args={[0.1, 4, 4]} />
      <meshStandardMaterial color={"red"} opacity={1} />
    </mesh>
  );
}
