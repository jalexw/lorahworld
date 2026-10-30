// prefab-ghost.ts
//
// What the prefab preview draws: the prefab's blocks as cells relative to
// its anchor, each in its block's colour, and the bounds it claims — built
// once per prefab, rotation and seed (a castle's layout is rolled from the
// seed) at the origin, so following the crosshair only moves it. No ground
// is read here: the foundation the server adds under it is not shown. Pure,
// apart from a small cache.

import { BLOCK_TYPE_COLORS } from "@/game/world/blocks/block-colors";
import {
  getPrefabDefinition,
  rotatePrefabOffset,
  type IPrefabBounds,
  type PrefabId,
  type PrefabRotation,
} from "@lorahworld/common/Prefabs";
import { Color } from "three";

export interface IPrefabGhost {
  /** Each block's cell (its minimum corner) from the anchor, x, y, z. */
  readonly cells: Float32Array;
  /** Each block's colour, r, g, b (linear). */
  readonly colors: Float32Array;
  readonly count: number;
  /** The cells it claims, from the anchor. */
  readonly bounds: IPrefabBounds;
  /** Which way along the ground (dx, dz) its front faces. */
  readonly front: readonly [dx: number, dz: number];
}

const CACHE_SIZE = 8 as const satisfies number;
const cache = new Map<string, IPrefabGhost>();
const color = new Color();

export function prefabGhost(prefab_id: PrefabId, rotation: PrefabRotation, seed: number): IPrefabGhost {
  const prefab = getPrefabDefinition(prefab_id);
  const key = `${prefab_id}:${rotation}:${prefab.seeded ? seed >>> 0 : 0}`;
  const cached = cache.get(key);
  if (cached) {
    return cached;
  }
  const { blocks, bounds } = prefab.place({ anchor: [0, 0, 0], rotation, seed });
  const cells = new Float32Array(blocks.length * 3);
  const colors = new Float32Array(blocks.length * 3);
  blocks.forEach((block, i): void => {
    cells.set(block.position, 3 * i);
    color.set(BLOCK_TYPE_COLORS[block.block_type]);
    colors.set([color.r, color.g, color.b], 3 * i);
  });
  const ghost: IPrefabGhost = {
    cells,
    colors,
    count: blocks.length,
    bounds,
    front: rotatePrefabOffset(0, 1, rotation),
  };
  if (cache.size >= CACHE_SIZE) {
    cache.delete(cache.keys().next().value!);
  }
  cache.set(key, ghost);
  return ghost;
}
