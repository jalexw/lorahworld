import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Merge the parts of one hair style into a single geometry. Every builder
 * above produces indexed geometry with positions and normals; anything with
 * extra attributes (uvs from three's primitives) is trimmed to match.
 */
export function mergeHairParts(parts: readonly BufferGeometry[]): BufferGeometry {
  const normalized: BufferGeometry[] = parts.map((part: BufferGeometry) => {
    const trimmed: BufferGeometry = part.clone();
    for (const name of Object.keys(trimmed.attributes)) {
      if (name !== "position" && name !== "normal") {
        trimmed.deleteAttribute(name);
      }
    }
    if (!trimmed.getAttribute("normal")) {
      trimmed.computeVertexNormals();
    }
    return trimmed;
  });

  const merged: BufferGeometry | null = mergeGeometries(normalized, false);
  if (!merged) {
    throw new Error("Failed to merge hair geometry!");
  }
  return merged;
}
