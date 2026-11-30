import type { IStructureDefinition, StructureTypeId } from "../StructureType";
import { structureTypeIds } from "../StructureType";
import { GOBLIN_CAMP } from "./goblin-camp";
import { WIZARD_TOTEM } from "./wizard-totem";
import { ABANDONED_CASTLE } from "./abandoned-castle";
import { VILLAGE } from "./village";
import { TOWN } from "./town";

/** Every structure the world can build, keyed by its id. */
export const STRUCTURE_TYPES: Record<StructureTypeId, IStructureDefinition> = {
  goblin_camp: GOBLIN_CAMP,
  wizard_totem: WIZARD_TOTEM,
  abandoned_castle: ABANDONED_CASTLE,
  village: VILLAGE,
  town: TOWN,
};

export function getStructureDefinition(
  structure_id: StructureTypeId,
): IStructureDefinition {
  const definition: IStructureDefinition | undefined =
    STRUCTURE_TYPES[structure_id];
  if (!definition) {
    throw new Error(`Unknown structure: '${String(structure_id)}'`);
  }
  return definition;
}

export function listStructureDefinitions(): readonly IStructureDefinition[] {
  return structureTypeIds.map((structure_id) =>
    getStructureDefinition(structure_id),
  );
}
