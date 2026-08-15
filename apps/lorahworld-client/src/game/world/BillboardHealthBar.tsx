"use client";

import type { ReactElement } from "react";
import { Billboard } from "@react-three/drei";
import { extend } from "@react-three/fiber";
import { Mesh, MeshBasicMaterial, PlaneGeometry } from "three";

extend({ Mesh, MeshBasicMaterial, PlaneGeometry });

const BAR_WIDTH = 0.9;
const BAR_HEIGHT = 0.1;

export interface BillboardHealthBarProps {
  health: number;
  maxHealth: number;
  /** Height above the entity's base to float the bar at. */
  heightAboveBase: number;
}

/**
 * A camera-facing health bar floating above an entity (a mob or another
 * player), mirroring the HUD health bar's green → amber → red color ramp.
 */
export default function BillboardHealthBar({
  health,
  maxHealth,
  heightAboveBase,
}: BillboardHealthBarProps): ReactElement {
  const fraction: number =
    maxHealth > 0 ? Math.min(Math.max(health / maxHealth, 0), 1) : 0;
  const fillColor: string =
    fraction > 0.5 ? "#22c55e" : fraction > 0.25 ? "#fbbf24" : "#ef4444";

  return (
    <Billboard position={[0, heightAboveBase, 0]}>
      {/* Track */}
      <mesh>
        <planeGeometry args={[BAR_WIDTH, BAR_HEIGHT]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.55} />
      </mesh>
      {/* Fill, anchored to the left edge of the track */}
      {fraction > 0 && (
        <mesh
          position={[(-BAR_WIDTH * (1 - fraction)) / 2, 0, 0.001]}
          scale={[fraction, 1, 1]}
        >
          <planeGeometry args={[BAR_WIDTH - 0.02, BAR_HEIGHT - 0.03]} />
          <meshBasicMaterial color={fillColor} />
        </mesh>
      )}
    </Billboard>
  );
}
