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
  type IVillageStructureDefinition,
  type StructureTypeId,
} from "@lorahworld/common/Structures";
import {
  planVillageLayout,
  villageBlocks,
  villageMaxReach,
  VILLAGE_CLEARING_MARGIN,
} from "@lorahworld/common/Villages";
import { getNpcTypeDefinition } from "@lorahworld/common/Npcs";
import { VILLAGE_RIFT_MARGIN } from "@lorahworld/common/GameState";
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
/** The seed the wiki's typical village (and town) is laid out from. */
const SAMPLE_VILLAGE_SEED = 7 as const satisfies number;

/** A typical village of a kind, laid out on level ground at the origin. */
function sampleVillageSite() {
  return { seed: SAMPLE_VILLAGE_SEED, centre_x: 0, centre_z: 0, floor_y: 0 };
}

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
    blocks =
      definition.layout === "village"
        ? villageBlocks(definition, sampleVillageSite())
        : structureBlocks(sampleCastleSite(definition, SAMPLE_CASTLE_SEED, DefaultChunkSize));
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
  if (definition.layout === "village") {
    const side: number = villageMaxReach(definition) * 2 + 1;
    return `Up to ${formatNumber(side)}×${formatNumber(side)} cells`;
  }
  const { width, depth } = abandonedCastleFootprintRange(definition.castle);
  const range = ([min, max]: [number, number]): string =>
    min === max ? formatNumber(min) : `${formatNumber(min)}–${formatNumber(max)}`;
  return `${range(width)} × ${range(depth)} cells`;
}

/** "Village Elder (always), Hunter (75%)…": who lives in a village of a kind. */
export function describeVillageResidents(definition: IVillageStructureDefinition): string {
  return definition.village.residents
    .map(({ npc_type_id, chance }) => {
      const name: string = getNpcTypeDefinition(npc_type_id).display_name;
      return chance >= 1 ? `${name} (always)` : `${name} (${formatNumber(chance * 100)}% of villages)`;
    })
    .join(", ");
}

/** "14 buildings and 3 farm plots, …, 4 roads out of the square and 2 lanes off them": a typical village of a kind. */
function describeSampleVillage(definition: IVillageStructureDefinition): string {
  const layout = planVillageLayout(definition.village, SAMPLE_VILLAGE_SEED);
  const main_roads: number = layout.roads.filter((road) => road.kind === "main").length;
  return `${formatNumber(layout.buildings.length)} buildings and ${formatNumber(layout.plots.length)} farm plots, ${formatNumber(layout.stalls.length)} market stalls and ${formatNumber(layout.lamp_posts.length)} lamp posts, ${formatNumber(main_roads)} roads out of the square and ${formatNumber(layout.roads.length - main_roads)} lanes off them`;
}

/** Who lives in a village, what it is like, and the rifts it keeps away. */
function villageStats(definition: IVillageStructureDefinition): WikiStat[] {
  return [
    {
      label: "Villagers",
      value: describeVillageResidents(definition),
      hint: "Each stands before their own home (the hunter by a log cabin, the innkeeper by the tavern…) or, without one, round the well or fountain — and each gives quests (see the Quests page)",
    },
    {
      label: "A typical one",
      value: describeSampleVillage(definition),
      hint: "Laid out afresh from every village's seed, in a style of its own: houses close round the square and looser further out, barns, fields and gardens at its edge",
    },
    {
      label: "Rifts",
      value: `Never within ${formatDistance(VILLAGE_RIFT_MARGIN)} of it`,
      hint: "No rift ever opens inside a village — neither at random nor by an admin's /rift",
    },
  ];
}

/** What a structure's guards (or, abandoned, its loot) are like. */
function garrisonStats(definition: IStructureDefinition): WikiStat[] {
  if (definition.layout === "village") {
    return villageStats(definition);
  }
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
  const rolled: boolean = definition.layout !== "fixed";
  const village: boolean = definition.layout === "village";
  const town: boolean = definition.structure_id === "town";
  return [
    ...garrisonStats(definition),
    {
      label: "Footprint",
      value: describeStructureFootprint(definition),
      hint: village
        ? `The most it may sprawl over, laid out afresh for every village. Its ground follows the land — level under each building, sloping between them — and is kept free of wild trees where it is built on and for ${formatNumber(VILLAGE_CLEARING_MARGIN)} cells round that (it plants trees of its own, and wildflowers still grow between the houses)`
        : rolled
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
      hint: village
        ? "Every village is different — these are a typical one's buildings, farm plots, market stalls, lamp posts, fences, hedges and trees, all made of ordinary blocks"
        : rolled
          ? "Every castle is different; this one stood on level ground. Its stone can be quarried like any other"
          : "Every block can be mined like any other; the garrison does not rebuild",
    },
    town
      ? {
          label: "Found in",
          value: "Every biome world, round its spawn",
          hint: "Its square stands at the world's origin, and every new player appears on it, south of the fountain. In the default generator's worlds the town sprawls on past the spawn plaza over the land around it; in the terraced ones it keeps to the plaza, and is smaller",
        }
      : {
          label: "Found in",
          value: describeStructureBiomes(definition.structure_id),
          hint: `The biomes of the default generator that roll it, and how often per chunk (never on the spawn plaza). Each also needs ground that will hold it${village ? " — for a village, dry and gentle land under all it may sprawl over" : ""}. Far fewer are built than are rolled: only one structure stands in any neighbourhood`,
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
