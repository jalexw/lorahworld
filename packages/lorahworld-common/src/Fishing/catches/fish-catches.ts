// fish-catches.ts
//
// The fish of the catch registry: perch in the mild shallows, trout
// almost anywhere, bass out in the deep, salmon where the water runs cold,
// the pufferfish in the deep of milder seas, the moonfish only by night
// and the golden carp, rare everywhere — luck draws it up.

import type { IFishingCatchDefinition } from "../FishingCatchDefinition";
import type { FishingCatchId } from "../FishingCatchId";

export const FISH_CATCHES = {
  perch: {
    catch_id: "perch",
    display_name: "Perch",
    kind: "fish",
    item_type_id: "perch",
    quantity: 1,
    habitats: [
      { climate: "cold", weight: 8 },
      { depth: "shallow", weight: 30 },
      { depth: "deep", weight: 14 },
    ],
    experience: 6,
  },
  trout: {
    catch_id: "trout",
    display_name: "Trout",
    kind: "fish",
    item_type_id: "trout",
    quantity: 1,
    habitats: [
      { climate: "cold", weight: 24 },
      { depth: "shallow", weight: 24 },
      { depth: "deep", weight: 18 },
    ],
    experience: 6,
  },
  bass: {
    catch_id: "bass",
    display_name: "Bass",
    kind: "fish",
    item_type_id: "bass",
    quantity: 1,
    habitats: [
      { climate: "cold", weight: 4 },
      { depth: "deep", weight: 26 },
      { depth: "shallow", weight: 6 },
    ],
    experience: 8,
  },
  salmon: {
    catch_id: "salmon",
    display_name: "Salmon",
    kind: "fish",
    item_type_id: "salmon",
    quantity: 1,
    habitats: [
      { climate: "cold", weight: 32 },
      { weight: 3 },
    ],
    experience: 8,
  },
  pufferfish: {
    catch_id: "pufferfish",
    display_name: "Pufferfish",
    kind: "fish",
    item_type_id: "pufferfish",
    quantity: 1,
    habitats: [{ climate: "mild", depth: "deep", weight: 9 }],
    experience: 10,
  },
  moonfish: {
    catch_id: "moonfish",
    display_name: "Moonfish",
    kind: "fish",
    item_type_id: "moonfish",
    quantity: 1,
    habitats: [{ time: "night", weight: 14 }],
    experience: 14,
  },
  golden_carp: {
    catch_id: "golden_carp",
    display_name: "Golden Carp",
    kind: "fish",
    item_type_id: "golden_carp",
    quantity: 1,
    habitats: [{ weight: 1.2 }],
    lucky: true,
    experience: 40,
  },
} as const satisfies Partial<Record<FishingCatchId, IFishingCatchDefinition>>;
