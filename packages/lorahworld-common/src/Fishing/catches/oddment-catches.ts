// oddment-catches.ts
//
// What else a line brings up: junk — a waterlogged stick, a water lily
// snagged on the hook (the alchemist's lily, in milder waters) — which
// luck brings up less often, and treasure sunk on the bed — a sheaf of
// lost arrows, an empty flask, a stoppered healing or water breathing
// draught — which luck brings up more often.

import type { IFishingCatchDefinition } from "../FishingCatchDefinition";
import type { FishingCatchId } from "../FishingCatchId";

export const ODDMENT_CATCHES = {
  sodden_stick: {
    catch_id: "sodden_stick",
    display_name: "Sodden Stick",
    kind: "junk",
    item_type_id: "tree_stick",
    quantity: 1,
    habitats: [{ weight: 7 }],
    experience: 2,
  },
  water_lily: {
    catch_id: "water_lily",
    display_name: "Water Lily",
    kind: "junk",
    item_type_id: "lily",
    quantity: 1,
    habitats: [{ climate: "mild", weight: 5 }],
    experience: 2,
  },
  sunken_arrows: {
    catch_id: "sunken_arrows",
    display_name: "Sunken Arrows",
    kind: "treasure",
    item_type_id: "arrow",
    quantity: [2, 5],
    habitats: [{ weight: 2 }],
    lucky: true,
    experience: 15,
  },
  lost_flask: {
    catch_id: "lost_flask",
    display_name: "Lost Flask",
    kind: "treasure",
    item_type_id: "glass_flask",
    quantity: 1,
    habitats: [{ weight: 1.5 }],
    lucky: true,
    experience: 15,
  },
  healing_draught: {
    catch_id: "healing_draught",
    display_name: "Healing Draught",
    kind: "treasure",
    item_type_id: "healing_potion",
    quantity: 1,
    habitats: [{ weight: 1 }],
    lucky: true,
    experience: 15,
  },
  water_breathing_draught: {
    catch_id: "water_breathing_draught",
    display_name: "Water Breathing Draught",
    kind: "treasure",
    item_type_id: "water_breathing_potion",
    quantity: 1,
    habitats: [{ weight: 1 }],
    lucky: true,
    experience: 15,
  },
} as const satisfies Partial<Record<FishingCatchId, IFishingCatchDefinition>>;
