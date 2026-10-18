// heightfield-build.ts
//
// Building a heightfield tile from a height function: the generators (and
// tests) describe the ground as a function of world (x, z), and every tile
// samples it at its own vertices — so two tiles sampling one function agree
// along their shared border exactly.

import type { HeightfieldTerrainDefinition, TerrainType, TerrainWater } from "../Terrain";
import { heightfieldMinHeight, sampleHeightfieldGrid } from "./heightfield-grid";

export interface IHeightfieldTileSpec {
  id: string;
  terrain_type: TerrainType;
  /** The footprint's minimum (x, z) corner, on the lattice. */
  origin_x: number;
  origin_z: number;
  width: number;
  length: number;
  /** The ground height at world (x, z), read at every vertex. */
  heightAt: (x: number, z: number) => number;
  water?: TerrainWater | null;
}

export function createHeightfieldTerrain(spec: IHeightfieldTileSpec): HeightfieldTerrainDefinition {
  const heights = sampleHeightfieldGrid(
    spec.origin_x,
    spec.origin_z,
    spec.width,
    spec.length,
    spec.heightAt,
  );
  const tile: HeightfieldTerrainDefinition = {
    type: "terrain",
    geometry_type: "heightfield",
    terrain_type: spec.terrain_type,
    id: spec.id,
    width: spec.width,
    length: spec.length,
    origin: [spec.origin_x, 0, spec.origin_z],
    heights,
    water: spec.water ?? null,
  };
  tile.origin[1] = heightfieldMinHeight(tile);
  return tile;
}
