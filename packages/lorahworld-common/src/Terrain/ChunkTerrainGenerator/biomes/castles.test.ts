import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import ChunkCoordinates from "@/ChunkCoordinates";
import { blockCellKey } from "@/Blocks/Block";
import {
  ABANDONED_CASTLE,
  abandonedCastleCellKeys,
  castleSiteSpanChunks,
  getStructureDefinition,
  isCellInAnyStructureClearing,
  structureFootprint,
  type IStructurePlan,
} from "@/Structures";
import { hashStringToSeed } from "../noise";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import { STRUCTURE_MIN_CHUNK_DISTANCE } from "./constants";
import { chunkBiome } from "./climate";
import { BIOME_DEFINITIONS } from "./biome-registry";
import { describeBiomeChunkSurface } from "./surface";
import {
  chunkDistanceFromSpawn,
  planChunkStructures,
  planStructuresOverlappingChunk,
} from "./structures";
import BiomesTerrainGenerator from "./generator";

const SEED = hashStringToSeed("example");
const CHUNK_SIZE = MockServerConfig.chunk_size;
const SEARCH_RADIUS = 100;
const context = { config: MockServerConfig, seed: SEED, isTerrainIdTaken: () => false };

/** Every structure the default generator builds within `SEARCH_RADIUS` chunks. */
function collect(): IStructurePlan[] {
  const plans: IStructurePlan[] = [];
  for (let x = -SEARCH_RADIUS; x <= SEARCH_RADIUS; x++) {
    for (let y = -SEARCH_RADIUS; y <= SEARCH_RADIUS; y++) {
      plans.push(...planChunkStructures(SEED, x, y, CHUNK_SIZE));
    }
  }
  return plans;
}

const ALL: IStructurePlan[] = collect();
const CASTLES: IStructurePlan[] = ALL.filter((plan) => plan.structure_id === "abandoned_castle");

/** The chunks a footprint covers. */
function footprintChunks(plan: IStructurePlan): [number, number][] {
  const footprint = structureFootprint(plan);
  const chunks: [number, number][] = [];
  for (let cy = Math.floor(footprint.min_z / CHUNK_SIZE); cy <= Math.floor(footprint.max_z / CHUNK_SIZE); cy++) {
    for (let cx = Math.floor(footprint.min_x / CHUNK_SIZE); cx <= Math.floor(footprint.max_x / CHUNK_SIZE); cx++) {
      chunks.push([cx, cy]);
    }
  }
  return chunks;
}

describe("abandoned castles in the biome generator", () => {
  test("stand within reach of spawn, but never near it, on land, off the plaza", () => {
    expect(CASTLES.length).toBeGreaterThan(3);
    const exclusion: number = getStructureDefinition("abandoned_castle").spawn_exclusion_chunk_radius;
    expect(exclusion).toBeGreaterThan(5);
    for (const plan of CASTLES) {
      for (const [cx, cy] of footprintChunks(plan)) {
        expect(chunkDistanceFromSpawn(cx, cy)).toBeGreaterThanOrEqual(exclusion);
        expect(isSpawnPlazaChunk(cx, cy)).toBeFalse();
        expect(BIOME_DEFINITIONS[chunkBiome(SEED, cx, cy)].is_water).toBeFalse();
      }
    }
  });

  test("rise on a plinth no taller than the castle allows, over ground no higher than its floor", () => {
    for (const plan of CASTLES) {
      const site = plan.site!;
      for (const [cx, cy] of footprintChunks(plan)) {
        const surface = describeBiomeChunkSurface(SEED, cx, cy, CHUNK_SIZE);
        const top: number = surface.origin[1] + ("rise" in surface ? surface.rise : 0);
        expect(top).toBeLessThanOrEqual(site.floor_y);
        expect(site.floor_y - surface.origin[1]).toBeLessThanOrEqual(
          ABANDONED_CASTLE.castle.max_foundation_levels,
        );
      }
    }
  });

  test("never overlap another structure's footprint", () => {
    // The spacing rule is enough on its own: no footprint spans the gap between two structures
    expect(castleSiteSpanChunks(ABANDONED_CASTLE, CHUNK_SIZE)).toBeLessThanOrEqual(
      STRUCTURE_MIN_CHUNK_DISTANCE,
    );
    for (const castle of CASTLES) {
      const a = structureFootprint(castle);
      for (const other of ALL) {
        if (other === castle) continue;
        const b = structureFootprint(other);
        const overlaps: boolean =
          a.min_x <= b.max_x && b.min_x <= a.max_x && a.min_z <= b.max_z && b.min_z <= a.max_z;
        expect(overlaps).toBeFalse();
      }
    }
  });

  test("are built chunk by chunk: every chunk a castle covers lays exactly its share, and nothing else grows inside", () => {
    for (const plan of CASTLES.slice(0, 3)) {
      const expected = abandonedCastleCellKeys(ABANDONED_CASTLE, plan);
      const laid = new Set<string>();
      for (const [cx, cy] of footprintChunks(plan)) {
        expect(planStructuresOverlappingChunk(SEED, cx, cy, CHUNK_SIZE)).toContainEqual(plan);
        const blocks = BiomesTerrainGenerator.generateChunkBlocks!(
          new ChunkCoordinates({ chunk_x: cx, chunk_y: cy, chunk_size: CHUNK_SIZE }),
          context,
        );
        for (const block of blocks) {
          const key = blockCellKey(...block.position);
          if (isCellInAnyStructureClearing([plan], block.position[0], block.position[2])) {
            // Inside the footprint only the castle's own blocks stand
            expect(expected.has(key)).toBeTrue();
          }
          if (expected.has(key)) {
            laid.add(key);
          }
        }
      }
      expect(laid.size).toBe(expected.size);
    }
  });

  test("leave the chunks around them alone", () => {
    const plan = CASTLES[0]!;
    const covered = new Set(footprintChunks(plan).map(([cx, cy]) => `${cx},${cy}`));
    const [cx0, cy0] = footprintChunks(plan)[0]!;
    for (const [cx, cy] of [
      [cx0 - 1, cy0],
      [cx0, cy0 - 1],
    ] as const) {
      expect(covered.has(`${cx},${cy}`)).toBeFalse();
      expect(planStructuresOverlappingChunk(SEED, cx, cy, CHUNK_SIZE)).not.toContainEqual(plan);
    }
  });
});
