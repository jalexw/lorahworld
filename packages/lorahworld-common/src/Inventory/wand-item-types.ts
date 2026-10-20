import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import { WAND_SPELL_FOCUS } from "./item-spell-focus";
import { TOOL_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

/**
 * The wands: light one-handed spell foci that cast quicker but softer than
 * a staff (`WAND_SPELL_FOCUS`). The arcane, frost and enchantment schools
 * are cast only through their own wands, which hold three of their
 * school's spells; the elemental schools and life each have a wand beside
 * their staff, casting the staff's own spells and holding two. Their icons
 * and held models are drawn from one wand recipe in each school's colours
 * (the client's `wand-sprites.ts` and `WandModel.tsx`).
 */
export const WAND_ITEM_TYPE_IDS = [
  "mage_wand",
  "frost_wand",
  "enchanter_wand",
  "ember_wand",
  "tide_wand",
  "gale_wand",
  "stone_wand",
  "willow_wand",
] as const;

export type WandItemTypeId = (typeof WAND_ITEM_TYPE_IDS)[number];

/** How many spells a new school's wand holds beside its own. */
export const SCHOOL_WAND_ABILITY_SLOT_COUNT = 3 as const satisfies number;

/** How many spells an elemental (or life) wand holds beside its own, like a staff. */
export const ELEMENTAL_WAND_ABILITY_SLOT_COUNT = 2 as const satisfies number;

const WAND_HINT = "Casts quicker but softer than a staff";

export const WAND_ITEM_TYPES: Record<WandItemTypeId, ItemTypeDefinition> = {
  mage_wand: {
    item_type_id: "mage_wand",
    display_name: "Mage's Wand",
    description: `A plain rod of pale birch tipped with a violet crystal — every mage's first focus. Left click looses Zoltraak, right click raises Defensive Magic; can be taught three more arcane spells — press R to switch between them. ${WAND_HINT}.`,
    icon_path: "/items/mage_wand.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "spell", spell_id: "zoltraak", secondary_spell_id: "defensive_magic" },
    ability_slots: { tree_id: "arcane_magic", count: SCHOOL_WAND_ABILITY_SLOT_COUNT },
    spell_focus: WAND_SPELL_FOCUS,
  },
  frost_wand: {
    item_type_id: "frost_wand",
    display_name: "Frost Wand",
    description: `A wand of blue-white ash furred with rime, a shard of never-melting ice at its tip. Left click flings ice shards, right click bursts a frost nova around you; can be taught three more frost spells — press R to switch between them. ${WAND_HINT}.`,
    icon_path: "/items/frost_wand.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "spell", spell_id: "ice_shard", secondary_spell_id: "frost_nova" },
    ability_slots: { tree_id: "frost_magic", count: SCHOOL_WAND_ABILITY_SLOT_COUNT },
    spell_focus: WAND_SPELL_FOCUS,
  },
  enchanter_wand: {
    item_type_id: "enchanter_wand",
    display_name: "Enchanter's Wand",
    description: `A slender wand of gilded rosewood wound with silver wire, a pearl of soft light at its tip. Left click sends a Boon to quicken an ally, right click calls a Lumen to light your way; can be taught three more enchantments — press R to switch between them. ${WAND_HINT}.`,
    icon_path: "/items/enchanter_wand.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "spell", spell_id: "boon", secondary_spell_id: "lumen" },
    ability_slots: { tree_id: "enchantment", count: SCHOOL_WAND_ABILITY_SLOT_COUNT },
    spell_focus: WAND_SPELL_FOCUS,
  },
  ember_wand: {
    item_type_id: "ember_wand",
    display_name: "Ember Wand",
    description: `A charred wand of blackthorn with a coal still glowing at its tip. Casts fireballs, and can be taught two more fire spells — press R to switch between them. ${WAND_HINT}.`,
    icon_path: "/items/ember_wand.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "spell", spell_id: "fireball" },
    ability_slots: { tree_id: "fire_magic", count: ELEMENTAL_WAND_ABILITY_SLOT_COUNT },
    spell_focus: WAND_SPELL_FOCUS,
  },
  tide_wand: {
    item_type_id: "tide_wand",
    display_name: "Tide Wand",
    description: `A wand of sea-worn driftwood capped with a bead of swirling water. Casts waterballs, and can be taught two more water spells — press R to switch between them. ${WAND_HINT}.`,
    icon_path: "/items/tide_wand.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "spell", spell_id: "waterball" },
    ability_slots: { tree_id: "water_magic", count: ELEMENTAL_WAND_ABILITY_SLOT_COUNT },
    spell_focus: WAND_SPELL_FOCUS,
  },
  gale_wand: {
    item_type_id: "gale_wand",
    display_name: "Gale Wand",
    description: `A whippy wand of pale willow, a feather bound at its tip that never stops stirring. Casts wind gusts, and can be taught two more wind spells — press R to switch between them. ${WAND_HINT}.`,
    icon_path: "/items/gale_wand.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "spell", spell_id: "wind_gust" },
    ability_slots: { tree_id: "wind_magic", count: ELEMENTAL_WAND_ABILITY_SLOT_COUNT },
    spell_focus: WAND_SPELL_FOCUS,
  },
  stone_wand: {
    item_type_id: "stone_wand",
    display_name: "Stone Wand",
    description: `A stubby wand of root-wood clutching a pebble of raw bedrock. Casts rock blasts, and can be taught two more earth spells — press R to switch between them. ${WAND_HINT}.`,
    icon_path: "/items/stone_wand.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "spell", spell_id: "rock_blast" },
    ability_slots: { tree_id: "earth_magic", count: ELEMENTAL_WAND_ABILITY_SLOT_COUNT },
    spell_focus: WAND_SPELL_FOCUS,
  },
  willow_wand: {
    item_type_id: "willow_wand",
    display_name: "Willow Wand",
    description: `A green willow switch, still budding, with a warm glow at its tip. Left click sends a healing orb, right click mends your own wounds; can be taught two more life spells — press R to switch between them. ${WAND_HINT}.`,
    icon_path: "/items/willow_wand.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "spell", spell_id: "healing_orb", secondary_spell_id: "mend" },
    ability_slots: { tree_id: "life_magic", count: ELEMENTAL_WAND_ABILITY_SLOT_COUNT },
    spell_focus: WAND_SPELL_FOCUS,
  },
};
