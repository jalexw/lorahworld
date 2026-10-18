"use client";

// HeightfieldTerrainMesh.tsx
//
// One smooth heightfield tile: its ground (one draw call per material its
// columns show — see `heightfield-geometry.ts`) and the water or ice over
// its hollows (`world/water/`).

import { memo, useEffect, useMemo, type ReactElement } from "react";
import { BufferAttribute, BufferGeometry } from "three";
import type { HeightfieldTerrainDefinition } from "@lorahworld/common/Terrain";
import { buildHeightfieldGeometry } from "./heightfield-geometry";
import { getHeightfieldMaterial } from "./heightfield-materials";
import WaterSurfaceMesh from "../../water/WaterSurfaceMesh";

function HeightfieldTerrainMesh({
  terrain,
}: {
  terrain: HeightfieldTerrainDefinition;
}): ReactElement | null {
  // Terrain definitions are immutable, so the geometry is built once per tile
  const built = useMemo(() => {
    const geometry = buildHeightfieldGeometry(terrain);
    if (!geometry) {
      return null;
    }
    const buffer = new BufferGeometry();
    buffer.setAttribute("position", new BufferAttribute(geometry.positions, 3));
    buffer.setAttribute("normal", new BufferAttribute(geometry.normals, 3));
    buffer.setAttribute("uv", new BufferAttribute(geometry.uvs, 2));
    buffer.setIndex(new BufferAttribute(geometry.indices, 1));
    geometry.groups.forEach((group, index) => buffer.addGroup(group.start, group.count, index));
    buffer.computeBoundingSphere();
    const materials = geometry.groups.map((group) => getHeightfieldMaterial(group.terrain_type));
    return { buffer, materials };
  }, [terrain]);

  useEffect(() => () => built?.buffer.dispose(), [built]);

  if (!built) {
    return null;
  }
  return (
    <>
      <mesh geometry={built.buffer} material={built.materials} receiveShadow />
      {terrain.water && <WaterSurfaceMesh terrain={terrain} />}
    </>
  );
}

export default memo(HeightfieldTerrainMesh);
