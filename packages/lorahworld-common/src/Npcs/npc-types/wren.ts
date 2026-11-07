// wren.ts — Wren, the vale's scout, waiting in the arrival meadow: a
// freckled young woman with an auburn ponytail in a green tunic and
// leather, her hunting bow in hand.

import { CurrentCharacterAppearanceConfigVersion } from "@/player/CurrentCharacterAppearanceConfigVersion";
import type { PlayerAppearanceDefinition } from "@/player/player-appearance-definition";
import { createStarterLoadout } from "@/Equipment/starter-outfit";
import type { INpcTypeDefinition } from "../NpcTypeDefinition";
import { WREN_DIALOG } from "../dialogs/wren";

const APPEARANCE = {
  version: CurrentCharacterAppearanceConfigVersion,
  skinColor: "#f2c4a4",
  bodyType: "female",
  rigStyle: "classic",
  height: 1,
  eyeColor: "#2f855a",
  eyeType: "round",
  eyeSize: 1.1,
  hairStyle: "high_ponytail",
  hairColor: "#a0461e",
  shirtColor: "#4d7c0f",
  pantsColor: "#5a3d22",
  shoeColor: "#6b4226",
  hasGlasses: false,
  mouthStyle: "grin",
  smile: 0.9,
  noseStyle: "upturned",
  chinStyle: "pointed",
  earStyle: "round",
  blush: 0.6,
  freckles: 1,
} as const satisfies PlayerAppearanceDefinition;

export const WREN_NPC_TYPE: INpcTypeDefinition = {
  npc_type_id: "wren",
  display_name: "Wren",
  title: "Scout of Hollowmere",
  description:
    "The vale's scout, who keeps watch from the ridges. She found you lying in the arrival meadow at dawn, where a rift had flickered shut.",
  appearance: APPEARANCE,
  equipment: {
    ...createStarterLoadout(APPEARANCE),
    torso: { item_type_id: "cloth_tunic", color: APPEARANCE.shirtColor },
    legs: { item_type_id: "leather_trousers" },
    feet: { item_type_id: "leather_boots" },
  },
  held_item_type_id: "hunting_bow",
  dialog: WREN_DIALOG,
};
