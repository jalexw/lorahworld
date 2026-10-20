"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  DodecahedronGeometry,
  Mesh,
  OctahedronGeometry,
  SphereGeometry,
  type BufferGeometry,
  type Material,
} from "three";
import useDisposable from "../shared/useDisposable";
import {
  createGlowMaterial,
  createRockMaterial,
  createSoftMaterial,
} from "../shared/effect-materials";
import { createMoteSample, sampleMote } from "./status-mote-motion";
import type { MoteShape } from "./status-effect-visuals";
import type { StatusLayerProps, TStatusLayerOf } from "./StatusLayerProps";

extend({ Mesh });

interface IMoteShapeLook {
  readonly geometry: () => BufferGeometry;
  readonly material: (color: string) => Material;
  /** Stretch of the unit shape: a feather is flat and long, a streak a thin dash. */
  readonly stretch: readonly [number, number, number];
  /** Whether it turns to lie along its path round the body. */
  readonly along_path: boolean;
}

/** What each mote shape is made of. */
const MOTE_SHAPES: Record<MoteShape, IMoteShapeLook> = {
  glow: {
    geometry: () => new SphereGeometry(1, 8, 6),
    material: (color) => createGlowMaterial(color, 0.85),
    stretch: [1, 1, 1],
    along_path: false,
  },
  stone: {
    geometry: () => new DodecahedronGeometry(1, 0),
    material: (color) => createRockMaterial(color),
    stretch: [1, 0.85, 1],
    along_path: false,
  },
  feather: {
    geometry: () => new SphereGeometry(1, 8, 6),
    material: (color) => createSoftMaterial(color),
    stretch: [0.9, 0.18, 2.6],
    along_path: true,
  },
  streak: {
    geometry: () => new SphereGeometry(1, 8, 6),
    material: (color) => createGlowMaterial(color, 0.75),
    stretch: [0.45, 0.45, 5],
    along_path: true,
  },
  flake: {
    geometry: () => new OctahedronGeometry(1, 0),
    material: (color) => createGlowMaterial(color, 0.9),
    stretch: [1, 1, 1],
    along_path: false,
  },
};

/** Motes are sized for a body this tall and scaled with the one they circle. */
const REFERENCE_HEIGHT = 1.8;

/**
 * A swarm of motes moving round the body — streaks racing round a
 * hastened runner's feet, stones circling the stoneskinned, embers rising
 * off the empowered, blue motes round the clear-minded, feathers drifting
 * down round the featherfallen, frost falling off a chilled mob. One
 * geometry and one material shared by the swarm; each mote placed every
 * frame from the pure `sampleMote`.
 */
export default function MoteSwarmLayer({
  layer,
  body,
}: StatusLayerProps<TStatusLayerOf<"motes">>): ReactElement {
  const moteRefs = useRef<(Mesh | null)[]>([]);
  const look: IMoteShapeLook = MOTE_SHAPES[layer.shape];
  const geometry = useDisposable(look.geometry, [look]);
  const material = useDisposable(() => look.material(layer.color), [look, layer.color]);
  const sample = useMemo(() => createMoteSample(), []);
  const size: number = layer.size * Math.min(2.5, Math.max(0.6, body.height / REFERENCE_HEIGHT));

  useFrame((state) => {
    const t: number = state.clock.elapsedTime;
    for (let index = 0; index < layer.count; index++) {
      const mesh = moteRefs.current[index];
      if (!mesh) continue;
      sampleMote(layer.motion, index, layer.count, t, layer.speed, body, sample);
      mesh.position.set(sample.x, sample.y, sample.z);
      const scale: number = Math.max(0.001, size * sample.scale);
      mesh.scale.set(scale * look.stretch[0], scale * look.stretch[1], scale * look.stretch[2]);
      if (look.along_path) {
        // Lying along the way it travels round the body, a feather rocking as it drifts
        mesh.rotation.set(
          layer.shape === "feather" ? Math.sin(t * 2.5 + index) * 0.5 : 0,
          -sample.heading,
          layer.shape === "feather" ? Math.cos(t * 1.8 + index) * 0.4 : 0,
        );
      } else {
        mesh.rotation.set(t * 0.9 + index, t * 1.3 + index * 2, 0);
      }
    }
  });

  return (
    <>
      {Array.from({ length: layer.count }, (_, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            moteRefs.current[index] = mesh;
          }}
          geometry={geometry}
          material={material}
          scale={0.001}
        />
      ))}
    </>
  );
}
