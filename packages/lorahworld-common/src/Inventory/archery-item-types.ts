import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import { BULK_ITEM_MAX_STACK_SIZE, TOOL_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

/**
 * The archery kit: the bows (whose draw time, damage and arrow speed live
 * in the bow registry, `@/Archery`) and the arrows they loose. Like tools,
 * a bow takes a whole slot; arrows stack like any bulk item, and one is
 * spent per shot. Icons are rendered from the sprites in the client's
 * `archery-sprites.ts` by `scripts/render-item-icons.ts`.
 */
export const ARCHERY_ITEM_TYPE_IDS = ["hunting_bow", "longbow", "arrow"] as const;

export type ArcheryItemTypeId = (typeof ARCHERY_ITEM_TYPE_IDS)[number];

export const ARCHERY_ITEM_TYPES: Record<ArcheryItemTypeId, ItemTypeDefinition> = {
  hunting_bow: {
    item_type_id: "hunting_bow",
    display_name: "Hunting Bow",
    description:
      "A supple bow of bent yew, strung with gut. Hold left click to draw and let go to loose an arrow — the longer the draw, the harder and farther it flies. Needs arrows.",
    icon_path: "/items/hunting_bow.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "bow", bow_id: "hunting_bow" },
  },
  longbow: {
    item_type_id: "longbow",
    display_name: "Longbow",
    description:
      "A tall bow of laminated ash, taller than its archer is wide. Slow to draw, but its arrows fly flatter and hit nearly twice as hard. Needs arrows.",
    icon_path: "/items/longbow.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "bow", bow_id: "longbow" },
  },
  arrow: {
    item_type_id: "arrow",
    display_name: "Arrow",
    description:
      "A straight shaft with a flint head and goose fletching. A bow looses one per shot; an arrow that misses can be picked back up where it lands, but one that finds its mark is spent.",
    icon_path: "/items/arrow.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
  },
};
