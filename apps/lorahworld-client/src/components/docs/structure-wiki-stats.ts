import {
  getBlockTypeDefinition,
  type BlockType,
} from "@lorahworld/common/Blocks";
import {
  getMobTypeDefinition,
  listMobTypeDefinitions,
  type MobTypeDefinition,
  type MobTypeId,
} from "@lorahworld/common/Combat";
import {
  listStructureDefinitions,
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

/** How many blocks of each type a structure is built of, most first. */
export function countStructureBlocks(
  definition: IStructureDefinition,
): { block_type: BlockType; count: number }[] {
  const counts = new Map<BlockType, number>();
  for (const { block_type } of definition.blocks) {
    counts.set(block_type, (counts.get(block_type) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([block_type, count]) => ({ block_type, count }))
    .sort((a, b) => b.count - a.count);
}

/** "3 goblins" / "2 evil wizards": the garrison in words. */
export function describeStructureGarrison(
  definition: IStructureDefinition,
): string {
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

/** The stats the wiki shows for a structure, straight from the registry. */
export function buildStructureWikiStats(
  definition: IStructureDefinition,
): WikiStat[] {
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
    {
      label: "Footprint",
      value: `${definition.clear_radius * 2 + 1}×${definition.clear_radius * 2 + 1} cells`,
      hint: "The clearing the generator keeps free of trees and undergrowth around it",
    },
    {
      label: "Built from",
      value: countStructureBlocks(definition)
        .map(
          ({ block_type, count }) =>
            `${count}× ${getBlockTypeDefinition(block_type).display_name}`,
        )
        .join(", "),
      hint: "Every block can be mined like any other; the garrison does not rebuild",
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
      hint: "How far out from the world spawn the nearest one can stand — the starting lands are left free of guarded places",
    },
  ];
}

/** Anchor id for a structure's entry, so other pages can link straight to it. */
export function structureWikiAnchorId(structure_id: StructureTypeId): string {
  return `structure-${structure_id}`;
}
