// village-test-layouts.ts
//
// The villages the layout and decor tests walk: every kind, over many
// seeds, and the town held to its plaza (each laid out once).

import { TOWN, VILLAGE } from "@/Structures";
import type { IVillageStructureDefinition } from "@/Structures/StructureType";
import { planVillageLayout, type IVillageLayout } from "@/Villages";

export const VILLAGE_TEST_SEEDS: readonly number[] = Array.from({ length: 40 }, (_, i) => (i + 1) * 104_729);

export const VILLAGE_TEST_KINDS: readonly IVillageStructureDefinition[] = [VILLAGE, TOWN].map((definition) => {
  if (definition.layout !== "village") throw new Error("not a village");
  return definition;
});

/** What the terraced generator can give the town: its spawn plaza. */
export const TOWN_PLAZA_EXTENT = 38 as const satisfies number;

export interface IVillageTestLayout {
  readonly definition: IVillageStructureDefinition;
  readonly seed: number;
  readonly max_extent?: number;
  readonly layout: IVillageLayout;
}

let layouts: IVillageTestLayout[] | null = null;

/** Every kind of village over every seed, and the town again held to its plaza. */
export function villageTestLayouts(): readonly IVillageTestLayout[] {
  layouts ??= [...VILLAGE_TEST_KINDS.map((definition) => ({ definition, max_extent: undefined })), {
    definition: VILLAGE_TEST_KINDS[1]!,
    max_extent: TOWN_PLAZA_EXTENT,
  }].flatMap(({ definition, max_extent }) =>
    VILLAGE_TEST_SEEDS.map((seed) => ({
      definition,
      seed,
      max_extent,
      layout: planVillageLayout(definition.village, seed, max_extent),
    })),
  );
  return layouts;
}
