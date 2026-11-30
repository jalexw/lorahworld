// FishingCatchDefinition.ts
//
// One entry of the catch registry: what the line brings up, in which
// waters and how often (its habitats), how much fishing experience it
// earns, and whether luck (the fishing tree's) draws it up more often.

import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { FishingCatchId } from "./FishingCatchId";
import type {
  FishingTimeOfDay,
  FishingWaterClimate,
  FishingWaterDepth,
} from "./fishing-water";

/** What kind of thing a catch is: a fish, junk or treasure. */
export type FishingCatchKind = "fish" | "junk" | "treasure";

/**
 * Where a catch bites and how often there: a weight among everything
 * else that bites in the same water. A condition left out holds in any
 * water; a catch's weight in a water is that of its first habitat whose
 * conditions all hold (none, it does not bite there).
 */
export interface IFishingHabitat {
  readonly depth?: FishingWaterDepth;
  readonly climate?: FishingWaterClimate;
  readonly time?: FishingTimeOfDay;
  readonly weight: number;
}

export interface IFishingCatchDefinition {
  readonly catch_id: FishingCatchId;
  /** What the catch is called when it comes up ("Perch", "Sodden Stick"). */
  readonly display_name: string;
  readonly kind: FishingCatchKind;
  /** The item the catch is. */
  readonly item_type_id: ItemTypeId;
  /** How many come up at once: a number, or an inclusive [min, max]. */
  readonly quantity: number | readonly [number, number];
  readonly habitats: readonly IFishingHabitat[];
  /**
   * Whether the angler's luck draws it up more often (rare fish and all
   * treasure). Junk comes up less often with luck; other fish the same.
   */
  readonly lucky?: boolean;
  /** The fishing tree's experience a catch of it earns. */
  readonly experience: number;
}
