import type { ItemTypeId } from "@/Inventory/ItemTypeId";

/**
 * Every kind of bow. A bow is an item (its item type carries
 * `use_action: { kind: "bow", bow_id }`), and its numbers live here, the way
 * a staff's live on its spell — so a mob could one day draw the same bow.
 */
export const bowIds = ["hunting_bow", "longbow"] as const satisfies readonly string[];

export type BowId = (typeof bowIds)[number];

export function isBowId(value: unknown): value is BowId {
  return typeof value === "string" && (bowIds as readonly string[]).includes(value);
}

export interface BowDefinition {
  readonly bow_id: BowId;
  readonly display_name: string;
  /**
   * Seconds from starting the draw to full draw, before skills. Releasing
   * earlier looses a weaker, slower arrow (see `bow-shot.ts`); releasing
   * before `BOW_MIN_DRAW_FRACTION` of it lowers the bow without a shot.
   */
  readonly draw_seconds: number;
  /** Damage of an arrow loosed at full draw, before skills. */
  readonly damage: number;
  /** Launch speed (world units per second) of an arrow at full draw. */
  readonly arrow_speed: number;
  /** The item each shot takes out of the archer's inventory. */
  readonly ammo_item_type_id: ItemTypeId;
}
