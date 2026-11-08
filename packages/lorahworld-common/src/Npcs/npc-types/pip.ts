// pip.ts — Pip, a village child by the pond: small, curly-haired and
// freckled, in a mustard shirt and shorts.

import { CurrentCharacterAppearanceConfigVersion } from "@/player/CurrentCharacterAppearanceConfigVersion";
import { CHARACTER_HEIGHT_SCALE } from "@/player/character-height";
import type { PlayerAppearanceDefinition } from "@/player/player-appearance-definition";
import { createStarterLoadout } from "@/Equipment/starter-outfit";
import type { INpcTypeDefinition } from "../NpcTypeDefinition";
import { PIP_DIALOG } from "../dialogs/pip";

const APPEARANCE = {
  version: CurrentCharacterAppearanceConfigVersion,
  skinColor: "#f5cba7",
  bodyType: "male",
  rigStyle: "petite",
  height: CHARACTER_HEIGHT_SCALE.min,
  headScale: 1.1,
  eyeColor: "#7c4a1e",
  eyeType: "round",
  eyeSize: 1.4,
  hairStyle: "curly",
  hairColor: "#8b5a2b",
  shirtColor: "#e0a030",
  pantsColor: "#6b4a26",
  shoeColor: "#5a3d22",
  hasGlasses: false,
  mouthStyle: "open",
  smile: 1,
  noseStyle: "button",
  chinStyle: "round",
  earStyle: "round",
  blush: 1,
  freckles: 1,
} as const satisfies PlayerAppearanceDefinition;

export const PIP_NPC_TYPE: INpcTypeDefinition = {
  npc_type_id: "pip",
  display_name: "Pip",
  title: "Village Child",
  description: "A child of the village who plays by the meadow's pond, bursting with questions about rifts and the Demon King.",
  appearance: APPEARANCE,
  equipment: {
    ...createStarterLoadout(APPEARANCE),
    legs: { item_type_id: "cloth_shorts", color: APPEARANCE.pantsColor },
  },
  dialog: PIP_DIALOG,
};
