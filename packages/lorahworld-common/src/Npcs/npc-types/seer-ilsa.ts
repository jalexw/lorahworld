// seer-ilsa.ts — Ilsa the seer, by the chapel at the valley's end: a tall,
// elf-eared woman with long silver hair and violet eyes, robed in midnight
// blue, a wand in her hand.

import { CurrentCharacterAppearanceConfigVersion } from "@/player/CurrentCharacterAppearanceConfigVersion";
import type { PlayerAppearanceDefinition } from "@/player/player-appearance-definition";
import { createStarterLoadout } from "@/Equipment/starter-outfit";
import type { INpcTypeDefinition } from "../NpcTypeDefinition";
import { SEER_ILSA_DIALOG } from "../dialogs/seer-ilsa";

const APPEARANCE = {
  version: CurrentCharacterAppearanceConfigVersion,
  skinColor: "#f1d9c9",
  bodyType: "female",
  rigStyle: "classic",
  height: 1.08,
  eyeColor: "#8b5cf6",
  eyeType: "lashes",
  eyeSize: 1.1,
  hairStyle: "long",
  hairColor: "#cfd6e6",
  shirtColor: "#1e2a5a",
  pantsColor: "#1e2a5a",
  shoeColor: "#141a33",
  hasGlasses: false,
  mouthStyle: "lips",
  smile: 0.4,
  noseStyle: "pointed",
  noseSize: 0.8,
  chinStyle: "pointed",
  cheekbones: 0.8,
  earStyle: "elf",
  blush: 0.4,
  freckles: 0,
} as const satisfies PlayerAppearanceDefinition;

export const SEER_ILSA_NPC_TYPE: INpcTypeDefinition = {
  npc_type_id: "seer_ilsa",
  display_name: "Ilsa",
  title: "Seer of Hollowmere",
  description:
    "The vale's seer, who keeps the chapel by the rift at the valley's end. For seven years she has dreamt of one who walks out of a rift — and of the Demon King's fall.",
  appearance: APPEARANCE,
  equipment: {
    ...createStarterLoadout(APPEARANCE),
    torso: { item_type_id: "wizard_robe", color: APPEARANCE.shirtColor },
  },
  held_item_type_id: "mage_wand",
  dialog: SEER_ILSA_DIALOG,
};
