"use client";

// BirdShaderWarmup.tsx
//
// One bird drawn with the birds' material, for the load-time shader warm-up
// (`game/shaders/ShaderWarmupContent.tsx`): every kind's meshes share the
// one material, so one instance compiles the program the first flock on
// screen would otherwise stall a frame compiling. (It is the bushes'
// program today, but nothing keeps it so.)

import { useEffect, useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { InstancedMesh } from "three";
import { createBirdMaterial, getBirdModel } from "./model/bird-models";

extend({ InstancedMesh });

export default function BirdShaderWarmup(): ReactElement {
  const material = useMemo(() => createBirdMaterial(), []);
  useEffect(() => (): void => material.dispose(), [material]);
  return <instancedMesh args={[getBirdModel("songbird").body, material, 1]} />;
}
