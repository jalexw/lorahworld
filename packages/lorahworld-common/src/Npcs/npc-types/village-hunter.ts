// village-hunter.ts — the Hunter: a lean, freckled woman with an auburn
// ponytail, in leathers, a hunting bow in hand.

import { CurrentCharacterAppearanceConfigVersion } from "@/player/CurrentCharacterAppearanceConfigVersion";
import type { PlayerAppearanceDefinition } from "@/player/player-appearance-definition";
import { createStarterLoadout } from "@/Equipment/starter-outfit";
import type { INpcTypeDefinition } from "../NpcTypeDefinition";
import { VILLAGE_HUNTER_DIALOG } from "../dialogs/village-hunter";

const APPEARANCE = {
  version: CurrentCharacterAppearanceConfigVersion,
  skinColor: "#e0b090",
  bodyType: "female",
  rigStyle: "classic",
  height: 1.02,
  eyeColor: "#3f6212",
  eyeType: "cat",
  eyeSize: 0.95,
  hairStyle: "ponytail",
  hairColor: "#9a3412",
  shirtColor: "#7c5a3a",
  pantsColor: "#4a3b2c",
  shoeColor: "#5a3d22",
  hasGlasses: false,
  mouthStyle: "smirk",
  smile: 0.3,
  noseStyle: "pointed",
  noseSize: 0.95,
  chinStyle: "pointed",
  cheekbones: 0.6,
  earStyle: "round",
  blush: 0.3,
  freckles: 0.8,
} as const satisfies PlayerAppearanceDefinition;

export const VILLAGE_HUNTER_NPC_TYPE: INpcTypeDefinition = {
  npc_type_id: "village_hunter",
  display_name: "Hunter",
  title: "Village hunter",
  description:
    "The village's hunter keeps its larder full and its fields clear of vermin — and pays bounties on the slimes, goblins and bears that trouble it.",
  appearance: APPEARANCE,
  equipment: {
    ...createStarterLoadout(APPEARANCE),
    torso: { item_type_id: "leather_tunic" },
    legs: { item_type_id: "leather_trousers" },
    feet: { item_type_id: "leather_boots" },
  },
  held_item_type_id: "hunting_bow",
  dialog: VILLAGE_HUNTER_DIALOG,
};
