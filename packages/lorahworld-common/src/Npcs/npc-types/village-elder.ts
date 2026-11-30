// village-elder.ts — the Village Elder: a stooped old man with a grey
// comb-over and spectacles, in a long brown robe, leaning on a staff.

import { CurrentCharacterAppearanceConfigVersion } from "@/player/CurrentCharacterAppearanceConfigVersion";
import type { PlayerAppearanceDefinition } from "@/player/player-appearance-definition";
import { createStarterLoadout } from "@/Equipment/starter-outfit";
import type { INpcTypeDefinition } from "../NpcTypeDefinition";
import { VILLAGE_ELDER_DIALOG } from "../dialogs/village-elder";

const APPEARANCE = {
  version: CurrentCharacterAppearanceConfigVersion,
  skinColor: "#d6a280",
  bodyType: "male",
  rigStyle: "classic",
  height: 0.92,
  eyeColor: "#4b5563",
  eyeType: "sleepy",
  eyeSize: 0.85,
  hairStyle: "combover",
  hairColor: "#cfcac1",
  shirtColor: "#6d4c33",
  pantsColor: "#3f3428",
  shoeColor: "#3b2a1e",
  hasGlasses: true,
  mouthStyle: "lips",
  smile: 0.5,
  noseStyle: "roman",
  noseSize: 1.15,
  chinStyle: "square",
  cheekbones: 0.5,
  earStyle: "round",
  blush: 0.2,
  freckles: 0,
} as const satisfies PlayerAppearanceDefinition;

export const VILLAGE_ELDER_NPC_TYPE: INpcTypeDefinition = {
  npc_type_id: "village_elder",
  display_name: "Village Elder",
  title: "Speaks for the village",
  description:
    "Every village's elder keeps its square, by the well or the fountain. They know the old tales of the Demon King, and charge heroes with breaking his strongholds beyond the rifts.",
  appearance: APPEARANCE,
  equipment: {
    ...createStarterLoadout(APPEARANCE),
    torso: { item_type_id: "wizard_robe", color: APPEARANCE.shirtColor },
  },
  held_item_type_id: "earth_staff",
  dialog: VILLAGE_ELDER_DIALOG,
};
