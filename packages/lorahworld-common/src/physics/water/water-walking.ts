// water-walking.ts
//
// The world as a water walker meets it: open water's surface is ground,
// wherever it stands above the terrain beneath, and nothing is deep enough
// to wade in, sink in or be slowed by. Wrapping the collision this way lets
// every footing, wall and step rule apply to the water as they do to the
// land — a walker steps off a beach onto the sea, jumps on it, and one who
// casts it from the bottom of a lake is lifted to the surface (a body below
// the terrain is always set on top of it).

import type { IWorldCollision } from "../collision/WorldCollision";

const wrapped = new WeakMap<IWorldCollision, IWorldCollision>();

/** The collision with open water's surface as terrain (cached per collision). */
export function waterWalkingCollision(collision: IWorldCollision): IWorldCollision {
  if (!collision.sampleWaterLevel) {
    return collision;
  }
  let walker = wrapped.get(collision);
  if (!walker) {
    // Read through the collision on every call: a live collision (the
    // client's, kept in step with streaming) stays live behind the wrapper
    walker = {
      sampleTerrainHeight(x: number, z: number): number {
        const terrain: number = collision.sampleTerrainHeight(x, z);
        const water: number | null = collision.sampleWaterLevel?.(x, z) ?? null;
        return water === null ? terrain : Math.max(terrain, water);
      },
      solidBlockCellsInColumn: (cell_x: number, cell_z: number) =>
        collision.solidBlockCellsInColumn(cell_x, cell_z),
    };
    wrapped.set(collision, walker);
  }
  return walker;
}
