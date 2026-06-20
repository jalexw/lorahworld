import { describe, it, expect } from "bun:test";
import { z } from "zod";
import MockServerConfig from "@/tests/MockServerConfig";
import ChunkCoordinates from "@/ChunkCoordinates";
import {
  createTerrainDefinitionSchema,
  isSurfaceTerrainDefinition,
  type CliffTerrainDefinition,
  type TerrainDefinition,
  type TerrainGeometryType,
} from "@/Terrain";
import {
  TERRAIN_HEIGHT_STEP,
  terrainSurfaceHeightAt,
} from "@/Terrain/TerrainGeometry";
import { hashStringToSeed } from "./noise";
import HillsTerrainGenerator, {
  chunkHeightLevel,
  describeChunkSurface,
  OCEAN_HEIGHT_LEVEL,
  SPAWN_PLAZA_CHUNK_RADIUS,
} from "./hills-terrain-generator";
import type { IGenerateChunkTerrainContext } from "./IChunkTerrainGenerator";

const terrainDefinitionSchema = createTerrainDefinitionSchema(z);

const world_id = "example" as const;
const SEED = hashStringToSeed(world_id);
const CHUNK_SIZE = MockServerConfig.chunk_size;

function makeContext(): IGenerateChunkTerrainContext {
  return {
    config: MockServerConfig,
    seed: SEED,
    isTerrainIdTaken: () => false,
  };
}

function generate(chunk_x: number, chunk_y: number): TerrainDefinition[] {
  return HillsTerrainGenerator.generateChunkTerrain(
    new ChunkCoordinates({ chunk_x, chunk_y, chunk_size: CHUNK_SIZE }),
    makeContext(),
  );
}

function stripIds(terrains: readonly TerrainDefinition[]) {
  return terrains.map(({ id: _id, ...rest }) => rest);
}

/** Interpolated [base, top] of a cliff face at a point along its segment */
function cliffGapAtPoint(
  cliff: CliffTerrainDefinition,
  x: number,
  z: number,
): [base: number, top: number] | null {
  const [ox, base_start, oz] = cliff.origin;
  const along_x = cliff.width > 0;
  const span = along_x ? cliff.width : cliff.length;
  if (along_x ? Math.abs(z - oz) > 1e-9 : Math.abs(x - ox) > 1e-9) {
    return null; // point not on the face's border line
  }
  const offset = along_x ? x - ox : z - oz;
  if (offset < -1e-9 || offset > span + 1e-9) {
    return null;
  }
  const t = span > 0 ? offset / span : 0;
  const base = base_start + (cliff.base_end - base_start) * t;
  const top = cliff.top_start + (cliff.top_end - cliff.top_start) * t;
  return [base, top];
}

describe("HillsTerrainGenerator", () => {
  it("is deterministic for a given seed and chunk", () => {
    expect(stripIds(generate(7, -3))).toEqual(stripIds(generate(7, -3)));
    expect(stripIds(generate(-12, 9))).toEqual(stripIds(generate(-12, 9)));
  });

  it("forces flat grass at level 0 around the spawn", () => {
    for (let x = -SPAWN_PLAZA_CHUNK_RADIUS; x <= SPAWN_PLAZA_CHUNK_RADIUS; x++) {
      for (
        let y = -SPAWN_PLAZA_CHUNK_RADIUS;
        y <= SPAWN_PLAZA_CHUNK_RADIUS;
        y++
      ) {
        const surface = describeChunkSurface(SEED, x, y, CHUNK_SIZE);
        expect(surface.geometry_type).toBe("flat");
        expect(surface.terrain_type).toBe("GRASS");
        expect(surface.origin[1]).toBe(0);
      }
    }
  });

  it("keeps ocean chunks flat at the ocean level", () => {
    let oceanChunksSeen = 0;
    for (let x = -12; x <= 12; x++) {
      for (let y = -12; y <= 12; y++) {
        if (chunkHeightLevel(SEED, x, y) !== OCEAN_HEIGHT_LEVEL) continue;
        oceanChunksSeen++;
        const surface = describeChunkSurface(SEED, x, y, CHUNK_SIZE);
        expect(surface.geometry_type).toBe("flat");
        expect(surface.terrain_type).toBe("OCEAN");
        expect(surface.origin[1]).toBe(OCEAN_HEIGHT_LEVEL * TERRAIN_HEIGHT_STEP);
      }
    }
    expect(oceanChunksSeen).toBeGreaterThan(0);
  });

  it("generates schema-valid terrain with exactly one walkable surface per chunk", () => {
    for (let x = -8; x <= 8; x += 2) {
      for (let y = -8; y <= 8; y += 2) {
        const terrains = generate(x, y);
        expect(terrains.length).toBeGreaterThanOrEqual(1);
        const surfaces = terrains.filter(isSurfaceTerrainDefinition);
        expect(surfaces).toHaveLength(1);
        for (const terrain of terrains) {
          const parsed = terrainDefinitionSchema.safeParse(terrain);
          if (!parsed.success) {
            throw new Error(
              `Generated invalid terrain definition: ${JSON.stringify(terrain)}: ${parsed.error}`,
            );
          }
        }
      }
    }
  });

  it("produces every geometry type somewhere in the world", () => {
    const seen = new Set<TerrainGeometryType>();
    for (let x = -16; x <= 16 && seen.size < 4; x++) {
      for (let y = -16; y <= 16 && seen.size < 4; y++) {
        for (const terrain of generate(x, y)) {
          seen.add(terrain.geometry_type);
        }
      }
    }
    expect([...seen].sort()).toEqual([
      "cliff",
      "flat",
      "shallow_ramp",
      "steep_ramp",
    ]);
  });

  it("only produces ramps with 1-2 height levels of rise", () => {
    for (let x = -16; x <= 16; x++) {
      for (let y = -16; y <= 16; y++) {
        const surface = describeChunkSurface(SEED, x, y, CHUNK_SIZE);
        if (surface.geometry_type === "shallow_ramp") {
          expect(surface.rise).toBe(1 * TERRAIN_HEIGHT_STEP);
        } else if (surface.geometry_type === "steep_ramp") {
          expect(surface.rise).toBe(2 * TERRAIN_HEIGHT_STEP);
        }
      }
    }
  });

  it("seals every vertical gap between neighbouring chunks with exactly one cliff face", () => {
    const RANGE = 7;
    const sampleOffsets = [0.1, 0.3, 0.5, 0.7, 0.9];

    const generated = new Map<string, TerrainDefinition[]>();
    const terrainsFor = (x: number, y: number): TerrainDefinition[] => {
      const key = `${x},${y}`;
      let terrains = generated.get(key);
      if (!terrains) {
        terrains = generate(x, y);
        generated.set(key, terrains);
      }
      return terrains;
    };

    let gapsChecked = 0;
    for (let x = -RANGE; x <= RANGE; x++) {
      for (let y = -RANGE; y <= RANGE; y++) {
        const here = describeChunkSurface(SEED, x, y, CHUNK_SIZE);
        // Check the borders towards the east and south neighbours; the sweep
        // covers west/north borders from the other side.
        const borders = [
          {
            neighbour: describeChunkSurface(SEED, x + 1, y, CHUNK_SIZE),
            neighbourChunk: [x + 1, y] as const,
            pointAt: (t: number): [number, number] => [
              (x + 1) * CHUNK_SIZE,
              (y + t) * CHUNK_SIZE,
            ],
          },
          {
            neighbour: describeChunkSurface(SEED, x, y + 1, CHUNK_SIZE),
            neighbourChunk: [x, y + 1] as const,
            pointAt: (t: number): [number, number] => [
              (x + t) * CHUNK_SIZE,
              (y + 1) * CHUNK_SIZE,
            ],
          },
        ];

        for (const border of borders) {
          for (const t of sampleOffsets) {
            const [px, pz] = border.pointAt(t);
            const hereHeight = terrainSurfaceHeightAt(here, px, pz);
            const neighbourHeight = terrainSurfaceHeightAt(
              border.neighbour,
              px,
              pz,
            );
            expect(hereHeight).not.toBeNull();
            expect(neighbourHeight).not.toBeNull();
            const low = Math.min(hereHeight!, neighbourHeight!);
            const high = Math.max(hereHeight!, neighbourHeight!);
            if (high - low < 0.01) continue; // continuous surfaces; no face needed

            gapsChecked++;
            const candidateFaces = [
              ...terrainsFor(x, y),
              ...terrainsFor(...border.neighbourChunk),
            ].filter(
              (terrain): terrain is CliffTerrainDefinition =>
                terrain.geometry_type === "cliff",
            );
            const coveringFaces = candidateFaces.filter((face) => {
              const gap = cliffGapAtPoint(face, px, pz);
              return gap !== null && gap[1] - gap[0] > 0.01;
            });
            // Exactly one chunk owns the face for this point on the border
            expect(coveringFaces).toHaveLength(1);
            const [base, top] = cliffGapAtPoint(coveringFaces[0]!, px, pz)!;
            expect(base).toBeLessThanOrEqual(low + 1e-6);
            expect(top).toBeGreaterThanOrEqual(high - 1e-6);
          }
        }
      }
    }
    // The sweep should contain real elevation changes, or it proves nothing
    expect(gapsChecked).toBeGreaterThan(0);
  });
});
