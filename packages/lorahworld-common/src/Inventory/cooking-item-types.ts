// cooking-item-types.ts
//
// Home cooking: hearty dishes made over a campfire from what a farm and the
// woods give (see `@/Crafting/recipes/cooking-recipes.ts`) — a loaf of
// bread from the wheat harvest, a berry tart sweetened with honey, a whole
// pumpkin pie, a bowl of mushroom stew, a cut of game roasted on a spit,
// a honey cake and a fish grilled from the day's catch (see `@/Fishing`).
// Each mends more than the raw
// ingredients would alone, which is why it is worth stopping by the fire.
// Eaten like any food (the `consume` use action, see `apply-consume-item.ts`).
// Their icons are pixel-art recipes in the client's
// `game/world/textures/cooking-sprites.ts`, rendered by
// `scripts/render-item-icons.ts`.

import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { BULK_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const COOKING_ITEM_TYPE_IDS = [
  "bread",
  "berry_tart",
  "pumpkin_pie",
  "mushroom_stew",
  "roast_meat",
  "honey_cake",
  "grilled_fish",
] as const satisfies readonly ItemTypeId[];

export type CookingItemTypeId = (typeof COOKING_ITEM_TYPE_IDS)[number];

/** A loaf of bread: a little more than a cut of meat's worth, as quickly as berries go down. */
export const BREAD_HEAL_AMOUNT = 30 as const satisfies number;
export const BREAD_HEAL_DURATION_SECONDS = 5 as const satisfies number;

/** A berry tart: berries and honey baked together mend more than either. */
export const BERRY_TART_HEAL_AMOUNT = 50 as const satisfies number;
export const BERRY_TART_HEAL_DURATION_SECONDS = 5 as const satisfies number;

/** A slice of pumpkin pie: the heartiest dish, and the slowest to eat. */
export const PUMPKIN_PIE_HEAL_AMOUNT = 55 as const satisfies number;
export const PUMPKIN_PIE_HEAL_DURATION_SECONDS = 8 as const satisfies number;

/** A bowl of mushroom stew: warm and filling. */
export const MUSHROOM_STEW_HEAL_AMOUNT = 40 as const satisfies number;
export const MUSHROOM_STEW_HEAL_DURATION_SECONDS = 7 as const satisfies number;

/** Roast meat: the hunt's meat, browned over the fire, mends far more than it does raw. */
export const ROAST_MEAT_HEAL_AMOUNT = 55 as const satisfies number;
export const ROAST_MEAT_HEAL_DURATION_SECONDS = 6 as const satisfies number;

/** A honey cake: a sweet, quick bite. */
export const HONEY_CAKE_HEAL_AMOUNT = 35 as const satisfies number;
export const HONEY_CAKE_HEAL_DURATION_SECONDS = 4 as const satisfies number;

/** Grilled fish: any common fish cooked over the fire mends far more than raw. */
export const GRILLED_FISH_HEAL_AMOUNT = 45 as const satisfies number;
export const GRILLED_FISH_HEAL_DURATION_SECONDS = 5 as const satisfies number;

export const COOKING_ITEM_TYPES: Record<CookingItemTypeId, ItemTypeDefinition> = {
  bread: {
    item_type_id: "bread",
    display_name: "Bread",
    description:
      "A crusty golden loaf baked from the wheat harvest over a campfire. Eat it to mend your wounds — a hearty bite, still warm.",
    icon_path: "/items/bread.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: {
      kind: "consume",
      heal_amount: BREAD_HEAL_AMOUNT,
      heal_duration_seconds: BREAD_HEAL_DURATION_SECONDS,
    },
  },
  berry_tart: {
    item_type_id: "berry_tart",
    display_name: "Berry Tart",
    description:
      "A little tart of ripe berries baked in a golden crust and glazed with honey. Sweeter, and far more mending, than a handful of berries.",
    icon_path: "/items/berry_tart.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: {
      kind: "consume",
      heal_amount: BERRY_TART_HEAL_AMOUNT,
      heal_duration_seconds: BERRY_TART_HEAL_DURATION_SECONDS,
    },
  },
  pumpkin_pie: {
    item_type_id: "pumpkin_pie",
    display_name: "Pumpkin Pie",
    description:
      "A slice of spiced pumpkin pie, sweetened with honey, from a pie baked whole over a campfire. The heartiest meal there is — sit down and take your time over it.",
    icon_path: "/items/pumpkin_pie.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: {
      kind: "consume",
      heal_amount: PUMPKIN_PIE_HEAL_AMOUNT,
      heal_duration_seconds: PUMPKIN_PIE_HEAL_DURATION_SECONDS,
    },
  },
  mushroom_stew: {
    item_type_id: "mushroom_stew",
    display_name: "Mushroom Stew",
    description:
      "A wooden bowl of woodland mushrooms simmered slow over a campfire. Warms you right through, and mends your wounds.",
    icon_path: "/items/mushroom_stew.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: {
      kind: "consume",
      heal_amount: MUSHROOM_STEW_HEAL_AMOUNT,
      heal_duration_seconds: MUSHROOM_STEW_HEAL_DURATION_SECONDS,
    },
  },
  roast_meat: {
    item_type_id: "roast_meat",
    display_name: "Roast Meat",
    description:
      "A cut of wild game roasted on a spit over a campfire until it is brown and crackling. Mends your wounds far better than meat eaten raw.",
    icon_path: "/items/roast_meat.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: {
      kind: "consume",
      heal_amount: ROAST_MEAT_HEAL_AMOUNT,
      heal_duration_seconds: ROAST_MEAT_HEAL_DURATION_SECONDS,
    },
  },
  honey_cake: {
    item_type_id: "honey_cake",
    display_name: "Honey Cake",
    description:
      "A little round cake of wheat and honey, a berry pressed on top, baked golden over a campfire. A sweet, quick bite on the road.",
    icon_path: "/items/honey_cake.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: {
      kind: "consume",
      heal_amount: HONEY_CAKE_HEAL_AMOUNT,
      heal_duration_seconds: HONEY_CAKE_HEAL_DURATION_SECONDS,
    },
  },
  grilled_fish: {
    item_type_id: "grilled_fish",
    display_name: "Grilled Fish",
    description:
      "A fish from the day's catch grilled golden over a campfire, crisp-skinned and flaky. Mends far more than a fish eaten raw.",
    icon_path: "/items/grilled_fish.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: {
      kind: "consume",
      heal_amount: GRILLED_FISH_HEAL_AMOUNT,
      heal_duration_seconds: GRILLED_FISH_HEAL_DURATION_SECONDS,
    },
  },
};
