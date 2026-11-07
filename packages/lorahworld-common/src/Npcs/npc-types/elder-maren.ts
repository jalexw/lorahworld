// elder-maren.ts — Elder Maren, by the fountain in the village square: a
// small, white-haired old woman in a sage robe, leaning on a healer's
// staff.

import { CurrentCharacterAppearanceConfigVersion } from "@/player/CurrentCharacterAppearanceConfigVersion";
import type { PlayerAppearanceDefinition } from "@/player/player-appearance-definition";
import { createStarterLoadout } from "@/Equipment/starter-outfit";
import type { INpcTypeDefinition } from "../NpcTypeDefinition";
import { ELDER_MAREN_DIALOG } from "../dialogs/elder-maren";

const APPEARANCE = {
  version: CurrentCharacterAppearanceConfigVersion,
  skinColor: "#e8bfa0",
  bodyType: "female",
  rigStyle: "classic",
  height: 0.9,
  eyeColor: "#6b7f5e",
  eyeType: "sleepy",
  eyeSize: 0.9,
  hairStyle: "bun",
  hairColor: "#ece8e0",
  shirtColor: "#5f7350",
  pantsColor: "#4a3b2c",
  shoeColor: "#3b2a1e",
  hasGlasses: true,
  mouthStyle: "lips",
  smile: 0.6,
  noseStyle: "roman",
  noseSize: 1,
  chinStyle: "round",
  cheekbones: 0.6,
  earStyle: "round",
  blush: 0.3,
  freckles: 0,
} as const satisfies PlayerAppearanceDefinition;

export const ELDER_MAREN_NPC_TYPE: INpcTypeDefinition = {
  npc_type_id: "elder_maren",
  display_name: "Elder Maren",
  title: "Elder of Hollowmere",
  description:
    "The village's elder, who keeps the square by the fountain. She remembers the old tales of the Demon King, and the seer's prophecy of the one who walks out of a rift.",
  appearance: APPEARANCE,
  equipment: {
    ...createStarterLoadout(APPEARANCE),
    torso: { item_type_id: "wizard_robe", color: APPEARANCE.shirtColor },
  },
  held_item_type_id: "healing_staff",
  dialog: ELDER_MAREN_DIALOG,
};
