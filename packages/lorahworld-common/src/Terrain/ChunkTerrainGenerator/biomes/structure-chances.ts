// structure-chances.ts
//
// How often each biome rolls each kind of structure, and how a chunk's
// single roll is shared between the kinds. Where the structures that pass
// the roll actually end up standing is `structures.ts`.

import { structureTypeIds, type StructureTypeId } from "@/Structures";
import type { BiomeId } from "./biome-registry";

export type StructureChances = Readonly<
  Partial<Record<StructureTypeId, number>>
>;

/** Water and the shores build nothing. */
const NO_STRUCTURES: StructureChances = {};

/**
 * The chance, per chunk of a biome, that it is built on — one structure at
 * most, the roll shared between the kinds in `STRUCTURE_ORDER`. Exported so
 * the wiki can quote which biomes each structure haunts. Goblins camp in
 * the greener lowlands; wizards raise their totems in bleaker places; the
 * abandoned castles stand on most land that is level enough to hold one
 * (most often the open plains and woods, rarely the jungle or desert).
 * Villages are rolled on the kinder land — never in the dead forest or the
 * mountains — and often, since few of those rolled are built: one needs
 * dry, gentle ground under the whole of its sprawl. The spawn town is never
 * rolled (it always stands at spawn).
 *
 * These are the odds of a chunk *rolling* a structure. Far fewer are built:
 * the winner must also be ground that will take it (flat for a camp or a
 * totem, level enough for a castle, dry and gentle for a village), outside
 * the starting lands, and must
 * out-rank every other candidate within `STRUCTURE_MIN_CHUNK_DISTANCE`
 * chunks (see `structures.ts`), which is what stops a huddle of six totems
 * crowding into one valley.
 */
export const BIOME_STRUCTURE_CHANCES: Record<BiomeId, StructureChances> = {
  ocean: NO_STRUCTURES,
  frozen_ocean: NO_STRUCTURES,
  beach: NO_STRUCTURES,
  stony_shore: NO_STRUCTURES,
  desert: { wizard_totem: 0.012, abandoned_castle: 0.0015, village: 0.01 },
  plains: { goblin_camp: 0.025, wizard_totem: 0.008, abandoned_castle: 0.0045, village: 0.032 },
  forest: { goblin_camp: 0.02, wizard_totem: 0.008, abandoned_castle: 0.004, village: 0.02 },
  cherry_grove: { goblin_camp: 0.01, abandoned_castle: 0.0035, village: 0.02 },
  dead_forest: { goblin_camp: 0.025, wizard_totem: 0.02, abandoned_castle: 0.0045 },
  savanna: { goblin_camp: 0.025, wizard_totem: 0.008, abandoned_castle: 0.0035, village: 0.02 },
  jungle: { goblin_camp: 0.015, abandoned_castle: 0.0015, village: 0.008 },
  tundra: { wizard_totem: 0.015, abandoned_castle: 0.0035, village: 0.01 },
  taiga: { goblin_camp: 0.015, wizard_totem: 0.008, abandoned_castle: 0.0035, village: 0.016 },
  autumn_forest: { goblin_camp: 0.02, wizard_totem: 0.008, abandoned_castle: 0.004, village: 0.02 },
  mountains: { wizard_totem: 0.015, abandoned_castle: 0.0025 },
  snowy_mountains: { wizard_totem: 0.012 },
};

/**
 * The order the kinds share a chunk's roll in. Part of a world's seed like
 * `DECORATION_ORDER`: append new kinds so existing worlds' structures stay
 * where they are.
 */
export const STRUCTURE_ORDER: readonly StructureTypeId[] = structureTypeIds;

/**
 * The widest total chance any biome rolls: a roll at or above this builds
 * nothing anywhere, so one hash rules a chunk out before its biome (or a
 * neighbour's) is ever worked out.
 */
export const MAX_BIOME_STRUCTURE_CHANCE: number = Math.max(
  ...Object.values(BIOME_STRUCTURE_CHANCES).map((chances) =>
    Object.values(chances).reduce((sum: number, chance: number) => sum + chance, 0),
  ),
);

/** The biomes a structure can be rolled in (for the wiki). */
export function listBiomesBuildingStructure(
  structure_id: StructureTypeId,
): BiomeId[] {
  return (Object.keys(BIOME_STRUCTURE_CHANCES) as BiomeId[]).filter(
    (biome) => (BIOME_STRUCTURE_CHANCES[biome][structure_id] ?? 0) > 0,
  );
}

/**
 * Which structure (if any) a roll in [0, 1) builds for a biome: the kinds
 * in `STRUCTURE_ORDER` each take their chance's slice of the roll in turn.
 */
export function structureForRoll(
  chances: StructureChances,
  roll: number,
): StructureTypeId | null {
  let threshold = 0;
  for (const structure_id of STRUCTURE_ORDER) {
    threshold += chances[structure_id] ?? 0;
    if (roll < threshold) {
      return structure_id;
    }
  }
  return null;
}
