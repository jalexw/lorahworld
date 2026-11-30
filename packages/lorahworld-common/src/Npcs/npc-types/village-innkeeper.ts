// village-innkeeper.ts — the Innkeeper: a broad, cheerful man with curly
// dark hair, in a cream tunic, keeping the tavern.

import { CurrentCharacterAppearanceConfigVersion } from "@/player/CurrentCharacterAppearanceConfigVersion";
import type { PlayerAppearanceDefinition } from "@/player/player-appearance-definition";
import { createStarterLoadout } from "@/Equipment/starter-outfit";
import type { INpcTypeDefinition } from "../NpcTypeDefinition";
import { VILLAGE_INNKEEPER_DIALOG } from "../dialogs/village-innkeeper";

const APPEARANCE = {
  version: CurrentCharacterAppearanceConfigVersion,
  skinColor: "#a8704f",
  bodyType: "male",
  rigStyle: "classic",
  bodyScale: 1.2,
  height: 1,
  eyeColor: "#3b2a1e",
  eyeType: "round",
  eyeSize: 0.95,
  hairStyle: "curly",
  hairColor: "#2b1d14",
  shirtColor: "#f5ead6",
  pantsColor: "#57534e",
  shoeColor: "#3b2a1e",
  hasGlasses: false,
  mouthStyle: "grin",
  smile: 0.9,
  noseStyle: "broad",
  noseSize: 1.15,
  chinStyle: "round",
  cheekbones: 0.4,
  earStyle: "round",
  blush: 0.6,
  freckles: 0,
} as const satisfies PlayerAppearanceDefinition;

export const VILLAGE_INNKEEPER_NPC_TYPE: INpcTypeDefinition = {
  npc_type_id: "village_innkeeper",
  display_name: "Innkeeper",
  title: "Keeps the tavern",
  description:
    "The innkeeper keeps the tavern of a village with one (or the square of a village without): news of the road, and standing orders for fish and berries for the kitchen.",
  appearance: APPEARANCE,
  equipment: {
    ...createStarterLoadout(APPEARANCE),
    torso: { item_type_id: "cloth_tunic", color: APPEARANCE.shirtColor },
  },
  dialog: VILLAGE_INNKEEPER_DIALOG,
};
