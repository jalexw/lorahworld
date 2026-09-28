import type { ILorahworldServerGameState } from "@/GameState/game-state-schema";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { SpellId } from "@/Combat/Spell";
import { giveInventoryItem } from "./giveInventoryItem";

/**
 * Where {@link giveSpellFoci} puts each staff: the first five slots, in
 * school order.
 */
export const SPELL_FOCUS_SLOTS = {
  fire_staff: 0,
  water_staff: 1,
  wind_staff: 2,
  earth_staff: 3,
  healing_staff: 4,
} as const satisfies Partial<Record<ItemTypeId, number>>;

/** The slot of the staff that casts each staff's own spell. */
const INNATE_SPELL_SLOTS: Partial<Record<SpellId, number>> = {
  fireball: SPELL_FOCUS_SLOTS.fire_staff,
  waterball: SPELL_FOCUS_SLOTS.water_staff,
  wind_gust: SPELL_FOCUS_SLOTS.wind_staff,
  rock_blast: SPELL_FOCUS_SLOTS.earth_staff,
  healing_orb: SPELL_FOCUS_SLOTS.healing_staff,
  mend: SPELL_FOCUS_SLOTS.healing_staff,
};

/**
 * Test helper: hand a joined player one of every staff (a cast names the
 * focus casting it, and players join with empty pockets).
 */
export function giveSpellFoci(state: ILorahworldServerGameState, uid: string): void {
  for (const [item_type_id, slot] of Object.entries(SPELL_FOCUS_SLOTS)) {
    giveInventoryItem(state, uid, item_type_id as ItemTypeId, 1, slot);
  }
}

/** The slot {@link giveSpellFoci} put the focus casting a staff's own spell in. */
export function spellFocusSlot(spell_id: SpellId): number {
  const slot = INNATE_SPELL_SLOTS[spell_id];
  if (slot === undefined) {
    throw new Error(`No staff casts '${spell_id}' on its own; bind it to one first`);
  }
  return slot;
}
