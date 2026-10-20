"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Mesh, RingGeometry, type MeshBasicMaterial, Group} from "three";
import useDisposable from "../shared/useDisposable";
import { createGlowMaterial } from "../shared/effect-materials";
import { loopPhase } from "../shared/effect-timeline";
import type { StatusLayerProps, TStatusLayerOf } from "./StatusLayerProps";

extend({ Group, Mesh, RingGeometry });

const RIPPLE_PERIOD_SECONDS = 1.6;
const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];

/**
 * Water walking: rings of aqua light rippling out from the walker's feet
 * one after another, as if every step landed on water — over a faint ring
 * of light where they stand, the footing the spell gives them.
 */
export default function FootRipplesLayer({
  layer,
  body,
}: StatusLayerProps<TStatusLayerOf<"foot_ripples">>): ReactElement {
  const rippleRefs = useRef<(Mesh | null)[]>([]);
  const geometry = useDisposable(() => new RingGeometry(0.88, 1, 40), []);
  const footingMaterial = useDisposable(() => createGlowMaterial(layer.color, 0.35), [layer.color]);
  // One material per ripple, each fading on its own
  const rippleMaterials = useMemo(
    (): MeshBasicMaterial[] => Array.from({ length: layer.count }, () => createGlowMaterial(layer.color, 0.5)),
    [layer.color, layer.count],
  );
  useDisposable(() => ({ dispose: () => rippleMaterials.forEach((material) => material.dispose()) }), [rippleMaterials]);
  const footing: number = body.radius * 1.3;

  useFrame((state) => {
    const t: number = state.clock.elapsedTime;
    rippleMaterials.forEach((material, index) => {
      const phase: number = loopPhase(t, RIPPLE_PERIOD_SECONDS, index / layer.count);
      rippleRefs.current[index]?.scale.setScalar(footing * (0.8 + phase * 2.4));
      material.opacity = 0.5 * (1 - phase);
    });
  });

  return (
    <group position={[0, 0.03, 0]}>
      <mesh geometry={geometry} material={footingMaterial} rotation={FLAT} scale={footing} />
      {rippleMaterials.map((material, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            rippleRefs.current[index] = mesh;
          }}
          geometry={geometry}
          material={material}
          rotation={FLAT}
          scale={footing}
        />
      ))}
    </group>
  );
}
