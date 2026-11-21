"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { MeshStandardMaterial } from "three";
import type { IWearablePattern } from "@lorahworld/common/Equipment";
import { getFabricPatternTexture } from "./fabric-texture";

extend({ MeshStandardMaterial });

export interface FabricMaterialProps {
  color: string;
  /** A print over the colour, drawn from the mesh's texture coordinates (in tiles). */
  pattern?: IWearablePattern | null;
  roughness?: number;
  metalness?: number;
}

/**
 * The material of a garment's cloth: plain colour, or — for printed cloth
 * — the print's texture, which already holds the cloth's colour under its
 * motif. A plain and a printed piece are different shader programs, so
 * switching between them builds a fresh material rather than toggling the
 * map on a compiled one.
 */
export default function FabricMaterial({
  color,
  pattern = null,
  roughness = 1,
  metalness = 0,
}: FabricMaterialProps): ReactElement {
  if (!pattern) {
    return <meshStandardMaterial key="plain" color={color} roughness={roughness} metalness={metalness} />;
  }
  return (
    <meshStandardMaterial
      key="printed"
      color="#ffffff"
      map={getFabricPatternTexture(color, pattern)}
      roughness={roughness}
      metalness={metalness}
    />
  );
}
