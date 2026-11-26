// bridge-test-world.ts
//
// The voxel bridge test world: flat grass at height 0 everywhere except a
// north-south trench one chunk wide (every chunk with chunk x = 1), whose
// stone floor sits TRENCH_DEPTH_LEVELS below the rims. Cliff faces seal both
// trench walls, and a one-cell-wide stone block walkway crosses the trench in
// chunk row 0, its top flush with the rims — so a player can walk straight
// across it without any height change, IF (and only if) voxel block
// collision holds them up. E2e tests walk the deck and assert the player
// never falls through; walking east anywhere else in chunk row 0 drops the
// player onto the trench floor, where the walls (far taller than the max
// step-up height) trap them.
//
// Everything here is deterministic and seed-independent, so tests can rely
// on exact coordinates via bridgeTestWorldLayout().

import {
  TERRAIN_DIRECTIONS,
  type SurfaceTerrainDefinition,
  type TerrainDefinition,
} from "@/Terrain";
import { TERRAIN_HEIGHT_STEP } from "@/Terrain/TerrainGeometry";
import type { IChunkTerrainGenerator } from "@/Terrain/ChunkTerrainGenerator/IChunkTerrainGenerator";
import generateUniqueTerrainId from "@/Terrain/ChunkTerrainGenerator/generateUniqueTerrainId";
import {
  chunkBorderSegment,
  cliffGapFaceForBorder,
  neighbourChunkCoords,
} from "@/Terrain/ChunkTerrainGenerator/chunk-border-helpers";
import {
  createWorldBlock,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import BLANK_EXAMPLE_UUID from "@/blank-example-uuid";
import type { ITestWorldDefinition } from "./ITestWorldDefinition";
import { DEFAULT_WORLD_MOVEMENT_FRICTION } from "@/WorldDefinition";

export const BRIDGE_TEST_WORLD_GENERATOR_ID = "test_bridge_v1" as const;
export const BRIDGE_TEST_WORLD_ID = "test-bridge" as const;

/** The chunk column (chunk x) the trench runs through, every chunk y. */
export const BRIDGE_TEST_WORLD_TRENCH_CHUNK_X = 1 as const satisfies number;
/** How many height levels the trench floor sits below the rims. */
export const BRIDGE_TEST_WORLD_TRENCH_DEPTH_LEVELS = 4 as const satisfies number;
/** The chunk row (chunk y) the bridge crosses the trench in. */
export const BRIDGE_TEST_WORLD_BRIDGE_CHUNK_Y = 0 as const satisfies number;

/** Ground height on both rims (and everywhere outside the trench). */
export const BRIDGE_TEST_WORLD_RIM_Y = 0 as const satisfies number;

/** Exact world coordinates of the fixture, for tests to walk through. */
export interface IBridgeTestWorldLayout {
  /** World x of the west trench wall (rim ends, trench floor begins). */
  trench_min_x: number;
  /** World x of the east trench wall (trench floor ends, rim resumes). */
  trench_max_x: number;
  /** Surface height of the trench floor. */
  floor_y: number;
  /** Ground height on both rims. */
  rim_y: number;
  /** World height of the bridge deck's walking surface (flush with the rims). */
  deck_top_y: number;
  /** Lattice z cell the deck occupies; the deck centerline is z cell + 0.5. */
  bridge_z_cell: number;
  /** Every deck block cell, west to east. */
  bridge_cells: readonly BlockCellPosition[];
}

export function bridgeTestWorldLayout(
  chunk_size: number,
): IBridgeTestWorldLayout {
  const trench_min_x = BRIDGE_TEST_WORLD_TRENCH_CHUNK_X * chunk_size;
  const trench_max_x = trench_min_x + chunk_size;
  const rim_y = BRIDGE_TEST_WORLD_RIM_Y;
  const floor_y =
    rim_y - BRIDGE_TEST_WORLD_TRENCH_DEPTH_LEVELS * TERRAIN_HEIGHT_STEP;
  // Mid-chunk in the bridge's chunk row, so the deck sits well inside the
  // chunk footprint (per-chunk block generation may not cross chunk borders).
  const bridge_z_cell =
    BRIDGE_TEST_WORLD_BRIDGE_CHUNK_Y * chunk_size + Math.floor(chunk_size / 2);
  // Deck cells span [cell_y, cell_y + 1), so a top flush with the rims means
  // the cells sit one lattice step below them.
  const deck_cell_y = rim_y - 1;
  const bridge_cells: BlockCellPosition[] = [];
  for (let x = Math.ceil(trench_min_x); x + 1 <= trench_max_x; x++) {
    bridge_cells.push([x, deck_cell_y, bridge_z_cell]);
  }
  return {
    trench_min_x,
    trench_max_x,
    floor_y,
    rim_y,
    deck_top_y: rim_y,
    bridge_z_cell,
    bridge_cells,
  };
}

// Surface descriptors carry a placeholder id so borders can be evaluated
// geometrically before a real unique id is assigned (same trick as the
// procedural generators).
const PLACEHOLDER_TERRAIN_ID = BLANK_EXAMPLE_UUID;

function isTrenchChunk(chunk_x: number): boolean {
  return chunk_x === BRIDGE_TEST_WORLD_TRENCH_CHUNK_X;
}

/** The walkable surface of a chunk (pure in the chunk coordinates). */
function describeBridgeWorldChunkSurface(
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): SurfaceTerrainDefinition {
  const layout = bridgeTestWorldLayout(chunk_size);
  const inTrench = isTrenchChunk(chunk_x);
  return {
    type: "terrain",
    id: PLACEHOLDER_TERRAIN_ID,
    geometry_type: "flat",
    terrain_type: inTrench ? "STONE" : "GRASS",
    width: chunk_size,
    length: chunk_size,
    origin: [
      chunk_x * chunk_size,
      inTrench ? layout.floor_y : layout.rim_y,
      chunk_y * chunk_size,
    ],
  };
}

export const BridgeTestWorldTerrainGenerator: IChunkTerrainGenerator = {
  id: BRIDGE_TEST_WORLD_GENERATOR_ID,
  display_name: "Voxel Bridge Test World",
  description:
    "E2e test fixture: flat grass at height 0 split by a north-south stone " +
    "trench one chunk wide and four height levels deep, crossed in chunk " +
    "row 0 by a one-block-wide stone walkway whose top is flush with the " +
    "rims. Exercises voxel block collision: crossing dry-shod is only " +
    "possible if players stand on blocks.",
  generateChunkTerrain(chunkCoords, { config, isTerrainIdTaken }) {
    const chunk_size: number = config.chunk_size;
    const chunk_x: number = chunkCoords.x;
    const chunk_y: number = chunkCoords.y;

    const issuedIds = new Set<string>();
    const nextTerrainId = (): string => {
      const id = generateUniqueTerrainId(
        (candidate) => issuedIds.has(candidate) || isTerrainIdTaken(candidate),
      );
      issuedIds.add(id);
      return id;
    };

    const surface = describeBridgeWorldChunkSurface(
      chunk_x,
      chunk_y,
      chunk_size,
    );
    const terrains: TerrainDefinition[] = [{ ...surface, id: nextTerrainId() }];

    // Seal the trench walls: each rim chunk bordering the trench emits the
    // cliff face along that border (the higher side emits, exactly like the
    // procedural generators).
    for (const side of TERRAIN_DIRECTIONS) {
      const [neighbour_x, neighbour_y] = neighbourChunkCoords(
        chunk_x,
        chunk_y,
        side,
      );
      const neighbour = describeBridgeWorldChunkSurface(
        neighbour_x,
        neighbour_y,
        chunk_size,
      );
      const face = cliffGapFaceForBorder(
        surface,
        neighbour,
        side,
        chunkBorderSegment(chunk_x, chunk_y, chunk_size, side),
      );
      if (face) {
        terrains.push({ ...face, id: nextTerrainId() });
      }
    }

    return terrains;
  },
  generateChunkBlocks(chunkCoords, { config }) {
    if (
      !isTrenchChunk(chunkCoords.x) ||
      chunkCoords.y !== BRIDGE_TEST_WORLD_BRIDGE_CHUNK_Y
    ) {
      return [];
    }
    const layout = bridgeTestWorldLayout(config.chunk_size);
    const blocks: WorldBlockDefinition[] = [];
    for (const cell of layout.bridge_cells) {
      blocks.push(createWorldBlock("STONE", cell));
    }
    return blocks;
  },
};

export const BridgeTestWorld: ITestWorldDefinition = {
  world_id: BRIDGE_TEST_WORLD_ID,
  display_name: "Voxel Bridge Test World",
  description: BridgeTestWorldTerrainGenerator.description,
  // Non-combat fixture: a randomly spawned mob must never shove a test's
  // player off (or into) the bridge crossing
  mob_spawning: "no-mobs",
  mob_despawning: "never",
  inventory_on_death: "keep_all",
  dungeon_portals: "disabled",
  building: "enabled",
  pvp: "enabled",
  movement_friction: DEFAULT_WORLD_MOVEMENT_FRICTION,
  atmosphere: "overworld",
  terrain_generator: BridgeTestWorldTerrainGenerator,
};

export default BridgeTestWorld;
