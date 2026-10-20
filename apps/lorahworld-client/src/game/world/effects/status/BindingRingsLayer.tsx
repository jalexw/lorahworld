"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Mesh, TorusGeometry, Group } from "three";
import useDisposable from "../shared/useDisposable";
import { createCoreMaterial, createGlowMaterial } from "../shared/effect-materials";
import type { StatusLayerProps, TStatusLayerOf } from "./StatusLayerProps";

extend({ Group, Mesh, TorusGeometry });

/**
 * Bound (Sorganeil, Glacial Prison, a tornado's grip): rings of light
 * locked round the held mob at its hips, chest and head, each a glowing
 * band with a bright thread inside, tilted a little and turning slowly
 * against its neighbours, drawing tight and easing in a slow pulse.
 */
export default function BindingRingsLayer({
  layer,
  body,
}: StatusLayerProps<TStatusLayerOf<"binding_rings">>): ReactElement {
  const ringRefs = useRef<(Group | null)[]>([]);
  const bandGeometry = useDisposable(() => new TorusGeometry(1, 0.05, 6, 40), []);
  const threadGeometry = useDisposable(() => new TorusGeometry(1, 0.014, 4, 40), []);
  const bandMaterial = useDisposable(() => createGlowMaterial(layer.color, 0.75), [layer.color]);
  const threadMaterial = useDisposable(() => createCoreMaterial(layer.accent_color), [layer.accent_color]);
  const reach: number = body.radius * 1.45;

  useFrame((state) => {
    const t: number = state.clock.elapsedTime;
    const grip: number = 1 - Math.max(0, Math.sin(t * 2.6)) * 0.08;
    bandMaterial.opacity = 0.6 + Math.sin(t * 5) * 0.15;
    ringRefs.current.forEach((ring, index) => {
      if (!ring) return;
      const direction: number = index % 2 === 0 ? 1 : -1;
      // Laid flat round the body (a torus faces +Z), tilting a little, turning in its own plane
      ring.rotation.set(-Math.PI / 2 + Math.sin(t * 0.9 + index) * 0.12, Math.cos(t * 0.7 + index) * 0.12, t * 0.8 * direction);
      ring.scale.setScalar(reach * grip);
    });
  });

  return (
    <>
      {Array.from({ length: layer.count }, (_, index) => {
        const height: number = body.height * (0.2 + (0.65 * index) / Math.max(1, layer.count - 1));
        return (
          <group
            key={index}
            ref={(ring) => {
              ringRefs.current[index] = ring;
            }}
            position={[0, height, 0]}
          >
            <mesh geometry={bandGeometry} material={bandMaterial} />
            <mesh geometry={threadGeometry} material={threadMaterial} />
          </group>
        );
      })}
    </>
  );
}
