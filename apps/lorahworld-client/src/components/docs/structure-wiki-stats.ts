import {
  getBlockTypeDefinition,
  type BlockType,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import {
  getMobTypeDefinition,
  listMobTypeDefinitions,
  type MobTypeDefinition,
  type MobTypeId,
} from "@lorahworld/common/Combat";
import {
  abandonedCastleFootprintRange,
  listStructureDefinitions,
  sampleCastleSite,
  structureBlocks,
  STRUCTURE_GUARD_LEASH_RADIUS,
  type IStructureDefinition,
  type StructureTypeId,
} from "@lorahworld/common/Structures";
import {
  BIOME_DEFINITIONS,
  BIOME_STRUCTURE_CHANCES,
  listBiomesBuildingStructure,
  STRUCTURE_MIN_CHUNK_DISTANCE,
} from "@lorahworld/common/ChunkTerrainGenerator";
import type { WikiStat } from "./wiki-stat-list";
import { formatDistance, formatNumber, formatSeconds } from "./stat-formatting";
import { describeCastleLootChests } from "./loot-wiki-stats";

/** The world seed the wiki's typical castle is rolled from. */
const SAMPLE_CASTLE_SEED = 1 as const satisfies number;

const sampleBlocks = new Map<StructureTypeId, readonly WorldBlockDefinition[]>();

/**
 * The blocks a structure is built of: a fixed structure's own, or a
 * typical rolled castle's (standing on level ground).
 */
function structureBlockTypes(definition: IStructureDefinition): readonly { block_type: BlockType }[] {
  if (definition.layout === "fixed") {
    return definition.blocks;
  }
  let blocks = sampleBlocks.get(definition.structure_id);
  if (!blocks) {
    blocks = structureBlocks(sampleCastleSite(definition, SAMPLE_CASTLE_SEED, DefaultChunkSize));
    sampleBlocks.set(definition.structure_id, blocks);
  }
  return blocks;
}

/**
 * How many blocks of each type a structure is built of, most first — for a
 * rolled castle, a typical one's.
 */
export function countStructureBlocks(
  definition: IStructureDefinition,
): { block_type: BlockType; count: number }[] {
  const counts = new Map<BlockType, number>();
  for (const { block_type } of structureBlockTypes(definition)) {
    counts.set(block_type, (counts.get(block_type) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([block_type, count]) => ({ block_type, count }))
    .sort((a, b) => b.count - a.count);
}

/** "3 goblins" / "2 evil wizards": the garrison in words ("None" when abandoned). */
export function describeStructureGarrison(
  definition: IStructureDefinition,
): string {
  if (definition.garrison.length === 0) {
    return "None — abandoned";
  }
  return definition.garrison
    .map(({ mob_type_id, count }) => {
      const name: string = getMobTypeDefinition(mob_type_id).display_name;
      return `${count} ${count === 1 ? name : `${name}s`}`;
    })
    .join(", ");
}

/** The structures whose garrison includes a mob type (for the mob page). */
export function listStructuresGarrisonedBy(
  mob_type_id: MobTypeId,
): IStructureDefinition[] {
  return listStructureDefinitions().filter((definition) =>
    definition.garrison.some((entry) => entry.mob_type_id === mob_type_id),
  );
}

/** The mob types that only ever appear as some structure's garrison. */
export function listGarrisonOnlyMobTypes(): MobTypeDefinition[] {
  return listMobTypeDefinitions().filter(
    (definition) =>
      definition.spawn_weight <= 0 &&
      listStructuresGarrisonedBy(definition.mob_type_id).length > 0,
  );
}

/** "Plains (5%), Forest (4%)": where the biome generator rolls a structure. */
export function describeStructureBiomes(structure_id: StructureTypeId): string {
  return listBiomesBuildingStructure(structure_id)
    .map((biome) => {
      const chance: number = BIOME_STRUCTURE_CHANCES[biome][structure_id] ?? 0;
      return `${BIOME_DEFINITIONS[biome].display_name} (${formatNumber(chance * 100)}% of chunks)`;
    })
    .join(", ");
}

/** "7×7 cells" / "27–33 × 33–39 cells": a structure's footprint. */
export function describeStructureFootprint(definition: IStructureDefinition): string {
  if (definition.layout === "fixed") {
    const side: number = definition.clear_radius * 2 + 1;
    return `${side}×${side} cells`;
  }
  const { width, depth } = abandonedCastleFootprintRange(definition.castle);
  const range = ([min, max]: [number, number]): string =>
    min === max ? formatNumber(min) : `${formatNumber(min)}–${formatNumber(max)}`;
  return `${range(width)} × ${range(depth)} cells`;
}

/** What a structure's guards (or, abandoned, its loot) are like. */
function garrisonStats(definition: IStructureDefinition): WikiStat[] {
  if (definition.garrison.length === 0) {
    return [
      {
        label: "Garrison",
        value: describeStructureGarrison(definition),
        hint: "Nobody guards it any more — only the monsters that roam everywhere at night",
      },
      ...(definition.layout === "castle"
        ? [
            {
              label: "Loot chests",
              value: describeCastleLootChests(definition),
              hint: "Filled when the castle is generated; take what you like (right click a chest), and break a chest to spill everything left in it",
            },
          ]
        : []),
    ];
  }
  return [
    {
      label: "Garrison",
      value: describeStructureGarrison(definition),
      hint: `Posted ${formatDistance(definition.garrison_spawn_radius)} out from the centre when a player first comes near; they wander no further than ${formatDistance(STRUCTURE_GUARD_LEASH_RADIUS)} from it unless chasing someone`,
    },
    {
      label: "Trigger radius",
      value: formatDistance(definition.trigger_radius),
      hint: "Come this close to the centre and the garrison appears",
    },
    {
      label: "Respawn time",
      value: formatSeconds(definition.respawn_seconds),
      hint: "How long the site stands empty after every guard is slain before it is manned again",
    },
  ];
}

/** The stats the wiki shows for a structure, straight from the registry. */
export function buildStructureWikiStats(
  definition: IStructureDefinition,
): WikiStat[] {
  const rolled: boolean = definition.layout === "castle";
  return [
    ...garrisonStats(definition),
    {
      label: "Footprint",
      value: describeStructureFootprint(definition),
      hint: rolled
        ? "Rolled afresh for every castle (and turned to face any way) — the castle and the open ground round it, which the generator keeps free of trees and undergrowth"
        : "The clearing the generator keeps free of trees and undergrowth around it",
    },
    {
      label: rolled ? "Built from (a typical one)" : "Built from",
      value: countStructureBlocks(definition)
        .map(
          ({ block_type, count }) =>
            `${count}× ${getBlockTypeDefinition(block_type).display_name}`,
        )
        .join(", "),
      hint: rolled
        ? "Every castle is different; this one stood on level ground. Its stone can be quarried like any other"
        : "Every block can be mined like any other; the garrison does not rebuild",
    },
    {
      label: "Found in",
      value: describeStructureBiomes(definition.structure_id),
      hint: "The biomes of the default generator that roll it, and how often per flat chunk (never on the spawn plaza). Far fewer are built than are rolled: only one structure stands in any neighbourhood",
    },
    {
      label: "Kept apart by",
      value: `${formatNumber(STRUCTURE_MIN_CHUNK_DISTANCE)} chunks`,
      hint: "No two structures of any kind are built closer together than this, however often their biome rolls them",
    },
    {
      label: "Kept from spawn by",
      value:
        definition.spawn_exclusion_chunk_radius > 0
          ? `${formatNumber(definition.spawn_exclusion_chunk_radius)} chunks`
          : "Nothing",
      hint: "How far out from the world spawn the nearest one can stand — the starting lands are left free of guarded places and castles alike",
    },
  ];
}

/** Anchor id for a structure's entry, so other pages can link straight to it. */
export function structureWikiAnchorId(structure_id: StructureTypeId): string {
  return `structure-${structure_id}`;
}
