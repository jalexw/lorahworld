import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ensureHairShade } from "./shade";

/** The attributes every hair part is trimmed to before merging. */
const HAIR_ATTRIBUTES: ReadonlySet<string> = new Set(["position", "normal", "color"]);

/**
 * Merge the parts of one hair style into a single geometry. Every builder
 * above produces indexed geometry with positions and normals, and the locks
 * their own shading (`color`); a part without shading takes the full shade,
 * and anything with extra attributes (uvs from three's primitives) is
 * trimmed to match.
 */
export function mergeHairParts(parts: readonly BufferGeometry[]): BufferGeometry {
  const normalized: BufferGeometry[] = parts.map((part: BufferGeometry) => {
    const trimmed: BufferGeometry = part.clone();
    for (const name of Object.keys(trimmed.attributes)) {
      if (!HAIR_ATTRIBUTES.has(name)) {
        trimmed.deleteAttribute(name);
      }
    }
    if (!trimmed.getAttribute("normal")) {
      trimmed.computeVertexNormals();
    }
    return ensureHairShade(trimmed);
  });

  const merged: BufferGeometry | null = mergeGeometries(normalized, false);
  if (!merged) {
    throw new Error("Failed to merge hair geometry!");
  }
  return merged;
}
