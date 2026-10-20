"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Mesh, SphereGeometry, Group } from "three";
import { getStatusEffectMagnitude } from "@lorahworld/common/StatusEffects";
import useDisposable from "../shared/useDisposable";
import { createGlowMaterial } from "../shared/effect-materials";
import { getHexShellGeometry } from "./barrier-shell-geometry";
import { barrierShellStrength } from "./status-effect-visuals";
import type { StatusLayerProps, TStatusLayerOf } from "./StatusLayerProps";

extend({ Group, Mesh, SphereGeometry });

/** The honeycomb's glow, and the faint skin of the bubble under it. */
const TILE_OPACITY = 0.34;
const SKIN_OPACITY = 0.07;

/**
 * Defensive magic's barrier: a translucent bubble of hexagonal cells of
 * violet light round the whole body, shimmering — a slow swell, a turning
 * lattice — and fading as hits wear it down (its magnitude, the damage it
 * can still soak, against the most it has held), until it breaks.
 */
export default function BarrierShellLayer({
  layer,
  body,
  effectsRef,
}: StatusLayerProps<TStatusLayerOf<"barrier_shell">>): ReactElement {
  const shellRef = useRef<Group | null>(null);
  const peakRef = useRef<number>(0);
  const tileMaterial = useDisposable(() => createGlowMaterial(layer.color, TILE_OPACITY), [layer.color]);
  const skinMaterial = useDisposable(() => createGlowMaterial(layer.accent_color, SKIN_OPACITY), [layer.accent_color]);
  // Round the body: a little taller than wide
  const halfHeight: number = body.height * 0.62;
  const halfWidth: number = Math.max(body.radius * 2.2, body.height * 0.42);

  useFrame((state) => {
    const t: number = state.clock.elapsedTime;
    const magnitude: number | undefined = effectsRef?.current
      ? getStatusEffectMagnitude(effectsRef.current, "barrier")
      : undefined;
    if (magnitude !== undefined) peakRef.current = Math.max(peakRef.current, magnitude);
    const strength: number = barrierShellStrength(magnitude, peakRef.current);
    const shimmer: number = 0.8 + Math.sin(t * 3.1) * 0.2;
    tileMaterial.opacity = TILE_OPACITY * strength * shimmer;
    skinMaterial.opacity = SKIN_OPACITY * strength;
    const shell = shellRef.current;
    if (shell) {
      const swell: number = 1 + Math.sin(t * 1.7) * 0.025;
      shell.scale.set(halfWidth * swell, halfHeight * swell, halfWidth * swell);
      shell.rotation.y = t * 0.25;
    }
  });

  return (
    <group ref={shellRef} position={[0, body.height * 0.5, 0]}>
      <mesh geometry={getHexShellGeometry()} material={tileMaterial} />
      <mesh material={skinMaterial} scale={0.985}>
        <sphereGeometry args={[1, 24, 16]} />
      </mesh>
    </group>
  );
}
