import { describe, expect, it } from "bun:test";
import { z } from "zod";
import {
  createHeightfieldTerrain,
  heightfieldCellSurface,
  heightfieldCellTerrainType,
  heightfieldCellWaterFrozen,
  heightfieldHasOpenWater,
  heightfieldRestingCellY,
  heightfieldSurfaceHeightAt,
  heightfieldSurfaceTerrainTypeAt,
  heightfieldWaterFrozenAt,
  heightfieldWaterLevelAt,
} from ".";
import { TERRAIN_TYPES, createTerrainDefinitionSchema, type HeightfieldTerrainDefinition } from "../Terrain";
import { isTillableTerrainType } from "@/Farming/tilling";
import { createWorldCollision } from "@/Blocks/block-collision";
import { bodyFootprint, maxTerrainHeightUnderFootprint } from "@/physics/collision/body-footprint";

const SIZE = 8;

/** Dry, level ground at 1 over the west half, a sea bed at -2 over the east (columns i ≥ 4). */
function coast(
  frozen: boolean,
  extras: Partial<Pick<HeightfieldTerrainDefinition, "surface_patches">> & { frozen_exceptions?: number[] } = {},
): HeightfieldTerrainDefinition {
  const tile = createHeightfieldTerrain({
    id: crypto.randomUUID(),
    terrain_type: "SAND",
    origin_x: 0,
    origin_z: 0,
    width: SIZE,
    length: SIZE,
    heightAt: (x) => (x <= 4 ? 1 : -2),
    water: { level: 0, frozen, ...(extras.frozen_exceptions ? { frozen_exceptions: extras.frozen_exceptions } : {}) },
  });
  if (extras.surface_patches) {
    tile.surface_patches = extras.surface_patches;
  }
  return tile;
}

const column = (i: number, j: number): number => j * SIZE + i;

describe("heightfield surface patches", () => {
  it("shows a patch's surface on its columns and the tile's own everywhere else", () => {
    const tile = coast(false, { surface_patches: [{ terrain_type: "SNOW", cells: [column(1, 2), column(2, 2)] }] });
    expect(heightfieldCellSurface(tile, 1, 2)).toBe("SNOW");
    expect(heightfieldCellTerrainType(tile, 2, 2)).toBe("SNOW");
    expect(heightfieldCellTerrainType(tile, 3, 2)).toBe("SAND");
    expect(heightfieldSurfaceTerrainTypeAt(tile, 1.5, 2.5)).toBe("SNOW");
    expect(heightfieldCellSurface(coast(false), 1, 2)).toBe("SAND");
  });

  it("gives a patch's shore and water bed its own material: gravel under snow, sand under grass", () => {
    const tile = coast(false, {
      surface_patches: [
        { terrain_type: "SNOW", cells: [column(6, 1)] },
        { terrain_type: "GRASS", cells: [column(6, 2)] },
      ],
    });
    expect(heightfieldCellTerrainType(tile, 6, 1)).toBe("GRAVEL");
    expect(heightfieldSurfaceTerrainTypeAt(tile, 6.5, 1.5)).toBe("GRAVEL");
    expect(heightfieldCellTerrainType(tile, 6, 2)).toBe("SAND");
  });

  it("takes cobblestone as dry, mild paving: never tilled, sand (never cold gravel) at the water", () => {
    const paved = coast(false, {
      surface_patches: [{ terrain_type: "COBBLESTONE", cells: [column(1, 2), column(6, 2)] }],
    });
    expect(heightfieldCellTerrainType(paved, 1, 2)).toBe("COBBLESTONE");
    expect(heightfieldSurfaceTerrainTypeAt(paved, 1.5, 2.5)).toBe("COBBLESTONE");
    // Things rest on it exactly as on gravel
    const gravelled = coast(false, { surface_patches: [{ terrain_type: "GRAVEL", cells: [column(1, 2)] }] });
    expect(heightfieldRestingCellY(paved, 1, 2)).toBe(1);
    expect(heightfieldRestingCellY(paved, 1, 2)).toBe(heightfieldRestingCellY(gravelled, 1, 2));
    // Under water its bed is the mild shore's sand
    expect(heightfieldCellTerrainType(paved, 6, 2)).toBe("SAND");
    expect(isTillableTerrainType("COBBLESTONE")).toBe(false);
    expect(createTerrainDefinitionSchema(z).safeParse(paved).success).toBe(true);
  });

  it("keeps every terrain type's place in the list the column codes index", () => {
    expect([...TERRAIN_TYPES]).toEqual([
      "GRASS",
      "OCEAN",
      "STONE",
      "SAND",
      "DIRT",
      "SNOW",
      "ICE",
      "GRAVEL",
      "DRY_GRASS",
      "AUTUMN_GRASS",
      "COBBLESTONE",
    ]);
  });

  it("is valid by the terrain schema, which turns away a negative column", () => {
    const schema = createTerrainDefinitionSchema(z);
    const tile = coast(false, {
      surface_patches: [{ terrain_type: "SNOW", cells: [0, 9] }],
      frozen_exceptions: [7],
    });
    expect(schema.safeParse(tile).success).toBe(true);
    expect(schema.safeParse(coast(false)).success).toBe(true);
    expect(schema.safeParse({ ...tile, surface_patches: [{ terrain_type: "SNOW", cells: [-1] }] }).success).toBe(false);
    expect(schema.safeParse({ ...tile, surface_patches: [{ terrain_type: "LAVA", cells: [1] }] }).success).toBe(false);
  });
});

describe("heightfield ice floes and leads", () => {
  it("freezes an open sea's exception columns into floes a body stands on", () => {
    const tile = coast(false, { frozen_exceptions: [column(6, 3)] });
    expect(heightfieldHasOpenWater(tile)).toBe(true);
    expect(heightfieldCellWaterFrozen(tile, 6, 3)).toBe(true);
    expect(heightfieldCellWaterFrozen(tile, 6, 4)).toBe(false);
    // On the floe: ice to stand on, no open water
    expect(heightfieldSurfaceHeightAt(tile, 6.5, 3.5)).toBe(0);
    expect(heightfieldWaterLevelAt(tile, 6.5, 3.5)).toBeNull();
    expect(heightfieldSurfaceTerrainTypeAt(tile, 6.5, 3.5)).toBe("ICE");
    // Beside it: the open sea over its bed
    expect(heightfieldSurfaceHeightAt(tile, 6.5, 4.5)).toBe(-2);
    expect(heightfieldWaterLevelAt(tile, 6.5, 4.5)).toBe(0);
    expect(heightfieldSurfaceTerrainTypeAt(tile, 6.5, 4.5)).toBe("SAND");
  });

  it("holds a body up on a floe's edge, as on a frozen tile's", () => {
    const tile = coast(false, { frozen_exceptions: [column(6, 3)] });
    for (const [x, z] of [[6, 3.5], [7, 3.5], [6.5, 3], [6.5, 4], [7, 4]] as const) {
      expect(heightfieldWaterFrozenAt(tile, x, z)).toBe(true);
      expect(heightfieldSurfaceHeightAt(tile, x, z)).toBe(0);
    }
    expect(heightfieldWaterFrozenAt(tile, 7.01, 3.5)).toBe(false);
    // A body overlapping the floe anywhere stands on it
    const collision = createWorldCollision([tile], [], SIZE);
    expect(maxTerrainHeightUnderFootprint(collision, bodyFootprint(7.2, 4.2, 0.3))).toBe(0);
    expect(maxTerrainHeightUnderFootprint(collision, bodyFootprint(7.5, 4.5, 0.3))).toBe(-2);
    expect(collision.sampleWaterLevel?.(7.5, 4.5)).toBe(0);
  });

  it("opens leads through a frozen sea at its exception columns", () => {
    const tile = coast(true, { frozen_exceptions: [column(5, 5), column(6, 5)] });
    expect(heightfieldHasOpenWater(tile)).toBe(true);
    expect(heightfieldHasOpenWater(coast(true))).toBe(false);
    expect(heightfieldWaterLevelAt(tile, 5.5, 5.5)).toBe(0);
    expect(heightfieldSurfaceHeightAt(tile, 6.5, 5.5)).toBe(-2);
    expect(heightfieldSurfaceTerrainTypeAt(tile, 6.5, 5.5)).toBe("SAND");
    expect(heightfieldWaterLevelAt(tile, 6.5, 6.5)).toBeNull();
    expect(heightfieldSurfaceTerrainTypeAt(tile, 6.5, 6.5)).toBe("ICE");
  });

  it("leaves dry ground as it is, whatever its column's ice", () => {
    const tile = coast(false, { frozen_exceptions: [column(1, 1)] });
    expect(heightfieldSurfaceHeightAt(tile, 1.5, 1.5)).toBe(1);
    expect(heightfieldSurfaceTerrainTypeAt(tile, 1.5, 1.5)).toBe("SAND");
  });
});
