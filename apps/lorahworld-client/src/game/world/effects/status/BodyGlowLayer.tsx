"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Mesh, SphereGeometry } from "three";
import useDisposable from "../shared/useDisposable";
import { createGlowMaterial } from "../shared/effect-materials";
import type { StatusLayerProps, TStatusLayerOf } from "./StatusLayerProps";

extend({ Mesh, SphereGeometry });

/** Above this a glow wavers like a heat haze rather than breathing. */
const HAZE_PULSE_HZ = 2.5;

/**
 * A faint glow of the effect's color wrapped round the whole body — the
 * ember warmth of the empowered, the frost on a chilled mob — breathing
 * slowly; a fast one (mana concealment's) wavers like a heat haze instead,
 * so the body seems to shimmer and blur at its edges.
 */
export default function BodyGlowLayer({
  layer,
  body,
}: StatusLayerProps<TStatusLayerOf<"body_glow">>): ReactElement {
  const glowRef = useRef<Mesh | null>(null);
  const material = useDisposable(() => createGlowMaterial(layer.color, layer.opacity), [layer.color, layer.opacity]);
  const halfHeight: number = body.height * 0.56;
  const halfWidth: number = Math.max(body.radius * 1.6, body.height * 0.25);
  const haze: boolean = layer.pulse_hz >= HAZE_PULSE_HZ;

  useFrame((state) => {
    const t: number = state.clock.elapsedTime * Math.PI * 2 * layer.pulse_hz;
    material.opacity = layer.opacity * (0.7 + 0.3 * Math.sin(t));
    const glow = glowRef.current;
    if (!glow) return;
    if (haze) {
      // Wavering out of step on each axis
      glow.scale.set(
        halfWidth * (1 + Math.sin(t * 1.3) * 0.05),
        halfHeight * (1 + Math.sin(t * 0.7) * 0.03),
        halfWidth * (1 + Math.cos(t * 1.1) * 0.05),
      );
    } else {
      glow.scale.set(halfWidth, halfHeight, halfWidth);
    }
  });

  return (
    <mesh ref={glowRef} material={material} position={[0, body.height * 0.5, 0]} scale={[halfWidth, halfHeight, halfWidth]}>
      <sphereGeometry args={[1, 20, 14]} />
    </mesh>
  );
}
