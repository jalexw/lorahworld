// captain-brannoc.ts — Captain Brannoc, the quartermaster at the armoury's
// door: a broad, square-jawed veteran in iron armour, sword in hand.

import { CurrentCharacterAppearanceConfigVersion } from "@/player/CurrentCharacterAppearanceConfigVersion";
import { CHARACTER_HEIGHT_SCALE } from "@/player/character-height";
import type { PlayerAppearanceDefinition } from "@/player/player-appearance-definition";
import { createStarterLoadout } from "@/Equipment/starter-outfit";
import type { INpcTypeDefinition } from "../NpcTypeDefinition";
import { CAPTAIN_BRANNOC_DIALOG } from "../dialogs/captain-brannoc";

const APPEARANCE = {
  version: CurrentCharacterAppearanceConfigVersion,
  skinColor: "#c68863",
  bodyType: "male",
  rigStyle: "classic",
  bodyScale: 1.15,
  height: CHARACTER_HEIGHT_SCALE.max,
  eyeColor: "#4a3520",
  eyeType: "oval",
  eyeSize: 0.9,
  hairStyle: "buzz",
  hairColor: "#3b2a1e",
  shirtColor: "#6b4a26",
  pantsColor: "#3f3f46",
  shoeColor: "#27272a",
  hasGlasses: false,
  mouthStyle: "smirk",
  smile: 0.3,
  noseStyle: "broad",
  noseSize: 1.1,
  chinStyle: "square",
  cheekbones: 0.5,
  earStyle: "round",
  blush: 0,
  freckles: 0,
} as const satisfies PlayerAppearanceDefinition;

export const CAPTAIN_BRANNOC_NPC_TYPE: INpcTypeDefinition = {
  npc_type_id: "captain_brannoc",
  display_name: "Captain Brannoc",
  title: "Quartermaster of the Armoury",
  description:
    "An old soldier who keeps the armoury on the smithy's terrace and drills new recruits in the training yard beside it. He arms you for the road.",
  appearance: APPEARANCE,
  equipment: {
    ...createStarterLoadout(APPEARANCE),
    torso: { item_type_id: "iron_cuirass" },
    legs: { item_type_id: "iron_greaves" },
    feet: { item_type_id: "iron_boots" },
  },
  held_item_type_id: "iron_sword",
  dialog: CAPTAIN_BRANNOC_DIALOG,
};
