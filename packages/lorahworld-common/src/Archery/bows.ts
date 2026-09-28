import { bowIds, type BowDefinition, type BowId } from "./BowDefinition";

/** Every bow, keyed by its {@link BowId}. */
export const BOWS: Record<BowId, BowDefinition> = {
  // Quick to draw and forgiving: the bow to learn on
  hunting_bow: {
    bow_id: "hunting_bow",
    display_name: "Hunting Bow",
    draw_seconds: 0.8,
    damage: 16,
    arrow_speed: 34,
    ammo_item_type_id: "arrow",
  },
  // Slow to draw, but it hits nearly twice as hard and flies flatter
  longbow: {
    bow_id: "longbow",
    display_name: "Longbow",
    draw_seconds: 1.3,
    damage: 28,
    arrow_speed: 46,
    ammo_item_type_id: "arrow",
  },
};

export function getBowDefinition(bow_id: BowId): BowDefinition {
  const definition = BOWS[bow_id];
  if (!definition) {
    throw new Error(`Unknown bow: '${String(bow_id)}'`);
  }
  return definition;
}

export function listBowDefinitions(): readonly BowDefinition[] {
  return bowIds.map((bow_id) => getBowDefinition(bow_id));
}
