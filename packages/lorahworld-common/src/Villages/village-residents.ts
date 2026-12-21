// village-residents.ts
//
// A village's people as NPCs in its world (`state.npcs`, see `@/Npcs`):
// each resident post of its layout as an NPC standing on the village's
// ground (`village-elevation.ts`), with an id of its own built from where the village stands
// — so the same villager comes back whenever the village is visited — and
// the blocks of its centrepiece, which say whether the village was really
// built there (a world generated before villages existed has none). Pure.

import type { BlockCellPosition } from "@/Blocks/Block";
import type { ServerNpcState } from "@/Npcs/ServerNpcState";
import { getPrefabDefinition } from "@/Prefabs/prefabs/registry";
import type { IVillageSite, IVillageStructureDefinition } from "@/Structures/StructureType";
import { villageElevation } from "./village-elevation";
import { villagePlanLayout } from "./village-site";

/** The id a village's resident goes by in its world. */
export function villageResidentNpcId(
  definition: IVillageStructureDefinition,
  site: IVillageSite,
  index: number,
): string {
  return `${definition.structure_id}_${site.centre_x}_${site.centre_z}_${index}`;
}

/** Everyone who lives in a village, standing at their posts. */
export function villageResidentNpcs(
  definition: IVillageStructureDefinition,
  site: IVillageSite,
): ServerNpcState[] {
  const elevation = villageElevation(definition, site);
  return villagePlanLayout(definition, site).residents.map((resident, index) => ({
    npc_id: villageResidentNpcId(definition, site, index),
    npc_type_id: resident.npc_type_id,
    position: [
      site.centre_x + resident.x + 0.5,
      elevation.heightAt(resident.x + 0.5, resident.z + 0.5),
      site.centre_z + resident.z + 0.5,
    ],
    facing_yaw: resident.facing_yaw,
  }));
}

/** The cells (and what stands in them) of a village's centrepiece: its well or fountain. */
export function villageCentrepieceCells(
  definition: IVillageStructureDefinition,
  site: IVillageSite,
): { cell: BlockCellPosition; block_type: string }[] {
  const { centrepiece } = villagePlanLayout(definition, site);
  return getPrefabDefinition(centrepiece.prefab_id)
    .place({
      anchor: [
        site.centre_x + centrepiece.x,
        villageElevation(definition, site).buildingY(centrepiece),
        site.centre_z + centrepiece.z,
      ],
      rotation: centrepiece.rotation,
      seed: 0,
    })
    .blocks.map((block) => ({ cell: block.position, block_type: block.block_type }));
}
