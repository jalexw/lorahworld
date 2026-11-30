// fishing-item-types.ts
//
// The angler's kit and catch (see `@/Fishing`): the fishing rod — right
// click open water to cast, right click again when a fish bites to reel it
// in —, the fish that bite in different waters — perch and trout anywhere,
// bass out in the deep, salmon where the water runs cold, pufferfish in
// the deep of warmer seas, the moonfish only by night and, rarest of all,
// the golden carp. A campfire grills the common ones (grilled fish is a
// dish with the rest of the home cooking, `cooking-item-types.ts`). The
// fish are food (the `consume` use action, see `apply-consume-item.ts`)
// except the pufferfish, which is an alchemist's ingredient. Their icons are pixel-art recipes in the client's
// `game/world/textures/fishing-sprites.ts`, rendered by
// `scripts/render-item-icons.ts`.

import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { BULK_ITEM_MAX_STACK_SIZE, TOOL_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const FISHING_ITEM_TYPE_IDS = [
  "fishing_rod",
  "perch",
  "trout",
  "bass",
  "salmon",
  "pufferfish",
  "moonfish",
  "golden_carp",
] as const satisfies readonly ItemTypeId[];

export type FishingItemTypeId = (typeof FISHING_ITEM_TYPE_IDS)[number];

/** The fish caught to eat, which a campfire grills (the `raw_fish` material group). */
export const RAW_FISH_ITEM_TYPE_IDS = [
  "perch",
  "trout",
  "bass",
  "salmon",
] as const satisfies readonly FishingItemTypeId[];

/** Raw fish: a small, quick meal, about a handful of berries' worth. */
export const PERCH_HEAL_AMOUNT = 18 as const satisfies number;
export const TROUT_HEAL_AMOUNT = 18 as const satisfies number;
export const BASS_HEAL_AMOUNT = 22 as const satisfies number;
export const SALMON_HEAL_AMOUNT = 25 as const satisfies number;
export const RAW_FISH_HEAL_DURATION_SECONDS = 5 as const satisfies number;

/** The moonfish: a night's catch, rich and silvery. */
export const MOONFISH_HEAL_AMOUNT = 40 as const satisfies number;
export const MOONFISH_HEAL_DURATION_SECONDS = 6 as const satisfies number;

/** The golden carp: the rarest catch, and a feast. */
export const GOLDEN_CARP_HEAL_AMOUNT = 80 as const satisfies number;
export const GOLDEN_CARP_HEAL_DURATION_SECONDS = 6 as const satisfies number;

function fish(
  item_type_id: FishingItemTypeId,
  display_name: string,
  description: string,
  heal_amount: number,
  heal_duration_seconds: number = RAW_FISH_HEAL_DURATION_SECONDS,
): ItemTypeDefinition {
  return {
    item_type_id,
    display_name,
    description,
    icon_path: `/items/${item_type_id}.png`,
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "consume", heal_amount, heal_duration_seconds },
  };
}

export const FISHING_ITEM_TYPES: Record<FishingItemTypeId, ItemTypeDefinition> = {
  fishing_rod: {
    item_type_id: "fishing_rod",
    display_name: "Fishing Rod",
    description:
      "A springy rod of whittled sticks, a line of twisted fibre and a little red-and-white float. Right click open water to cast; when the float bobs under, right click again to reel in your catch.",
    icon_path: "/items/fishing_rod.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "fish" },
  },
  perch: fish(
    "perch",
    "Perch",
    "A striped green-and-gold perch with spiny red fins. Bites in shallow and deep water alike, wherever it is not too cold. Eat it raw, or grill it over a campfire.",
    PERCH_HEAL_AMOUNT,
  ),
  trout: fish(
    "trout",
    "Trout",
    "A speckled trout with a rosy stripe down its side, at home in lakes and seas, warm or cold. Eat it raw, or grill it over a campfire.",
    TROUT_HEAL_AMOUNT,
  ),
  bass: fish(
    "bass",
    "Bass",
    "A heavy, dark-backed bass that lurks out in deep water. Eat it raw, or grill it over a campfire.",
    BASS_HEAL_AMOUNT,
  ),
  salmon: fish(
    "salmon",
    "Salmon",
    "A silver salmon with pink flesh, running in the cold waters by the snow and ice. Eat it raw, or grill it over a campfire.",
    SALMON_HEAL_AMOUNT,
  ),
  pufferfish: {
    item_type_id: "pufferfish",
    display_name: "Pufferfish",
    description:
      "A prickly yellow pufferfish, puffed up in a huff, from the deep of the warmer seas. Too spiny to eat — but an alchemist brews it into a potion of water breathing.",
    icon_path: "/items/pufferfish.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
  },
  moonfish: fish(
    "moonfish",
    "Moonfish",
    "A round, pearly fish that glimmers like moonlight. It only rises to a line after dark. Rich and filling.",
    MOONFISH_HEAL_AMOUNT,
    MOONFISH_HEAL_DURATION_SECONDS,
  ),
  golden_carp: fish(
    "golden_carp",
    "Golden Carp",
    "A gleaming golden carp, the rarest thing that swims — a lucky angler might land one anywhere. A feast fit for royalty.",
    GOLDEN_CARP_HEAL_AMOUNT,
    GOLDEN_CARP_HEAL_DURATION_SECONDS,
  ),
};
