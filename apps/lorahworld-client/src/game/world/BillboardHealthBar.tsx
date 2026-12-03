"use client";

import type { ReactElement } from "react";
import { Billboard } from "@react-three/drei";
import { extend } from "@react-three/fiber";
import { Mesh, MeshBasicMaterial, PlaneGeometry } from "three";

extend({ Mesh, MeshBasicMaterial, PlaneGeometry });

const BAR_WIDTH = 0.9;
const BAR_HEIGHT = 0.1;
/** How far the party's frame stands out round the bar. */
const PARTY_FRAME_MARGIN = 0.05;
/** The party's colour (emerald, as in the chat and on the maps). */
const PARTY_FRAME_COLOR = "#34d399";

export interface BillboardHealthBarProps {
  health: number;
  maxHealth: number;
  /** Height above the entity's base to float the bar at. */
  heightAboveBase: number;
  /** A member of the local player's party: the bar is framed in the party's colour. */
  partyMember?: boolean;
}

/**
 * A camera-facing health bar floating above an entity (a mob or another
 * player), mirroring the HUD health bar's green → amber → red color ramp —
 * framed in emerald over a member of the local player's party, so they
 * stand out in a crowd.
 */
export default function BillboardHealthBar({
  health,
  maxHealth,
  heightAboveBase,
  partyMember = false,
}: BillboardHealthBarProps): ReactElement {
  const fraction: number =
    maxHealth > 0 ? Math.min(Math.max(health / maxHealth, 0), 1) : 0;
  const fillColor: string =
    fraction > 0.5 ? "#22c55e" : fraction > 0.25 ? "#fbbf24" : "#ef4444";

  return (
    <Billboard position={[0, heightAboveBase, 0]}>
      {/* The party's frame, behind the track */}
      {partyMember && (
        <mesh position={[0, 0, -0.001]}>
          <planeGeometry args={[BAR_WIDTH + PARTY_FRAME_MARGIN * 2, BAR_HEIGHT + PARTY_FRAME_MARGIN * 2]} />
          <meshBasicMaterial color={PARTY_FRAME_COLOR} />
        </mesh>
      )}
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
