import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import { TOOL_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

/**
 * The grimoires: rare books of advanced magic, found in the hoards cleared
 * dungeons leave behind and in the treasure chests of abandoned castles.
 * Each teaches one spell — the ability skill that names it as its
 * `grimoire` (see `@/SkillTrees`) can only be learned while the book is in
 * its learner's inventory. It is not used up, so a party can pass one
 * round. Right click opens the skills dialog on its spell. Their icons are
 * drawn from one book recipe in each school's colours (the client's
 * `grimoire-sprites.ts`).
 */
export const GRIMOIRE_ITEM_TYPE_IDS = [
  "grimoire_hellfire",
  "grimoire_maelstrom",
  "grimoire_waldgose",
  "grimoire_earthquake",
  "grimoire_sanctuary",
  "grimoire_sorganeil",
  "grimoire_catastravia",
  "grimoire_judradjim",
  "grimoire_blizzard",
  "grimoire_wayfarers_blessing",
] as const;

export type GrimoireItemTypeId = (typeof GRIMOIRE_ITEM_TYPE_IDS)[number];

function grimoire(
  item_type_id: GrimoireItemTypeId,
  display_name: string,
  description: string,
): ItemTypeDefinition {
  return {
    item_type_id,
    display_name,
    description: `${description} Carry it to learn its spell from the skills dialog (K); it is not used up. Right click to open it.`,
    icon_path: `/items/${item_type_id}.png`,
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "study" },
  };
}

export const GRIMOIRE_ITEM_TYPES: Record<GrimoireItemTypeId, ItemTypeDefinition> = {
  grimoire_hellfire: grimoire(
    "grimoire_hellfire",
    "Grimoire of Hellfire",
    "A scorched book bound in red hide, its pages warm to the touch: the summoning of hellfire, a fire spell.",
  ),
  grimoire_maelstrom: grimoire(
    "grimoire_maelstrom",
    "Grimoire of the Maelstrom",
    "A swollen, salt-stained book that smells of the deep sea: the Maelstrom, a water spell.",
  ),
  grimoire_waldgose: grimoire(
    "grimoire_waldgose",
    "Grimoire of Waldgose",
    "A thin book whose pages never lie still, as if a wind were always turning them: Waldgose, the tornado magic — a wind spell.",
  ),
  grimoire_earthquake: grimoire(
    "grimoire_earthquake",
    "Grimoire of the Earthquake",
    "A heavy book with slate covers, dusted with grit: the Earthquake, an earth spell.",
  ),
  grimoire_sanctuary: grimoire(
    "grimoire_sanctuary",
    "Grimoire of Sanctuary",
    "A gentle book bound in green leather, a pressed flower at every chapter: Sanctuary, a life spell.",
  ),
  grimoire_sorganeil: grimoire(
    "grimoire_sorganeil",
    "Grimoire of Sorganeil",
    "A violet book with an eye stamped on its cover that seems to follow you: Sorganeil, the binding magic — an arcane spell.",
  ),
  grimoire_catastravia: grimoire(
    "grimoire_catastravia",
    "Grimoire of Catastravia",
    "A book bound in white and gold, its margins crowded with diagrams of falling light: Catastravia, an arcane spell.",
  ),
  grimoire_judradjim: grimoire(
    "grimoire_judradjim",
    "Grimoire of Judradjim",
    "A dark book whose clasp crackles when touched: Judradjim, the lightning-summoning magic — an arcane spell.",
  ),
  grimoire_blizzard: grimoire(
    "grimoire_blizzard",
    "Grimoire of the Blizzard",
    "A frost-rimed book, cold enough to sting the fingers: the Blizzard, a frost spell.",
  ),
  grimoire_wayfarers_blessing: grimoire(
    "grimoire_wayfarers_blessing",
    "Grimoire of the Wayfarer's Blessing",
    "A travel-worn little book, its corners soft with use and its last page signed by four companions: the Wayfarer's Blessing, an enchantment.",
  ),
};
