// structure-prefabs.ts
//
// The world generator's fixed structures (see `@/Structures`) as prefabs:
// the same blocks, in the same clearing, turned however the editor likes —
// but only the blocks. The garrison that defends a generated camp or totem
// comes from the world generator's plan of it, which a placed copy has no
// part in, so no goblin or wizard ever turns up at one.

import type { BlockType } from "@/Blocks/BlockType";
import type { IFixedStructureDefinition } from "@/Structures/StructureType";
import { GOBLIN_CAMP } from "@/Structures/structures/goblin-camp";
import { WIZARD_TOTEM } from "@/Structures/structures/wizard-totem";
import type { IPrefabDefinition, PrefabId } from "../PrefabType";
import { createVoxelPrefab } from "../voxel-prefab";

function fixedStructurePrefab(
  prefab_id: PrefabId,
  structure: IFixedStructureDefinition,
  foundation?: BlockType,
): IPrefabDefinition {
  return createVoxelPrefab({
    prefab_id,
    display_name: structure.display_name,
    description: `${structure.description} Set down from the map editor it stands empty: no garrison comes with it.`,
    voxels: structure.blocks,
    clear_radius: structure.clear_radius,
    ...(foundation ? { foundation } : {}),
  });
}

export const GOBLIN_CAMP_PREFAB: IPrefabDefinition = fixedStructurePrefab("goblin_camp", GOBLIN_CAMP);

/** The totem's plinth and pillars stand on stone wherever the ground falls away. */
export const WIZARD_TOTEM_PREFAB: IPrefabDefinition = fixedStructurePrefab(
  "wizard_totem",
  WIZARD_TOTEM,
  "STONE",
);
