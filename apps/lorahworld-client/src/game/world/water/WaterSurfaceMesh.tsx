"use client";

// WaterSurfaceMesh.tsx
//
// The water over one heightfield tile's hollows: open water drawn with the
// shared water shader (`water-shader.ts`), each vertex knowing how deep the
// water stands there; frozen water as a flat, glossy sheet of ice.

import { memo, useEffect, useMemo, type ReactElement } from "react";
import { BufferAttribute, BufferGeometry } from "three";
import type { HeightfieldTerrainDefinition } from "@lorahworld/common/Terrain";
import { buildWaterGeometry } from "./water-geometry";
import { getWaterMaterial } from "./water-material";
import { getIceSheetMaterial } from "../terrain/heightfield/heightfield-materials";

/** Water draws after the opaque world, and nearer surfaces over farther ones. */
const WATER_RENDER_ORDER = 1 as const satisfies number;

function WaterSurfaceMesh({
  terrain,
}: {
  terrain: HeightfieldTerrainDefinition;
}): ReactElement | null {
  const built = useMemo(() => {
    const water = buildWaterGeometry(terrain);
    if (!water || water.indices.length === 0) {
      return null;
    }
    const buffer = new BufferGeometry();
    buffer.setAttribute("position", new BufferAttribute(water.positions, 3));
    buffer.setIndex(new BufferAttribute(water.indices, 1));
    if (water.frozen) {
      const normals = new Float32Array(water.positions.length);
      for (let v = 1; v < normals.length; v += 3) {
        normals[v] = 1;
      }
      buffer.setAttribute("normal", new BufferAttribute(normals, 3));
      buffer.setAttribute("uv", new BufferAttribute(water.uvs, 2));
    } else {
      buffer.setAttribute("aDepth", new BufferAttribute(water.depths, 1));
    }
    buffer.computeBoundingSphere();
    return { buffer, frozen: water.frozen };
  }, [terrain]);

  useEffect(() => () => built?.buffer.dispose(), [built]);

  if (!built) {
    return null;
  }
  if (built.frozen) {
    return <mesh geometry={built.buffer} material={getIceSheetMaterial()} receiveShadow />;
  }
  return (
    <mesh
      geometry={built.buffer}
      material={getWaterMaterial()}
      renderOrder={WATER_RENDER_ORDER}
    />
  );
}

export default memo(WaterSurfaceMesh);
