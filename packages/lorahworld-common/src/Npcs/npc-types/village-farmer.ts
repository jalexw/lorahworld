// village-farmer.ts — the Farmer: a round, rosy woman with her hair in a
// bun under a straw hat, in a gingham dress, a hoe in hand.

import { CurrentCharacterAppearanceConfigVersion } from "@/player/CurrentCharacterAppearanceConfigVersion";
import type { PlayerAppearanceDefinition } from "@/player/player-appearance-definition";
import { createStarterLoadout } from "@/Equipment/starter-outfit";
import type { INpcTypeDefinition } from "../NpcTypeDefinition";
import { VILLAGE_FARMER_DIALOG } from "../dialogs/village-farmer";

const APPEARANCE = {
  version: CurrentCharacterAppearanceConfigVersion,
  skinColor: "#f0c4a4",
  bodyType: "female",
  rigStyle: "classic",
  bodyScale: 1.12,
  height: 0.95,
  eyeColor: "#1e3a8a",
  eyeType: "round",
  eyeSize: 1,
  hairStyle: "bun",
  hairColor: "#a16207",
  shirtColor: "#60a5fa",
  pantsColor: "#78350f",
  shoeColor: "#5a3d22",
  hasGlasses: false,
  mouthStyle: "grin",
  smile: 1,
  noseStyle: "button",
  noseSize: 1,
  chinStyle: "round",
  cheekbones: 0.4,
  earStyle: "round",
  blush: 1,
  freckles: 0.4,
} as const satisfies PlayerAppearanceDefinition;

export const VILLAGE_FARMER_NPC_TYPE: INpcTypeDefinition = {
  npc_type_id: "village_farmer",
  display_name: "Farmer",
  title: "Tends the fields",
  description:
    "The village's farmer works its fields and keeps its flock and hives, and is always glad of wheat, wool and honey brought in by a willing hand.",
  appearance: APPEARANCE,
  equipment: {
    ...createStarterLoadout(APPEARANCE),
    head: { item_type_id: "straw_hat" },
    torso: { item_type_id: "gingham_dress" },
    feet: { item_type_id: "leather_boots" },
  },
  held_item_type_id: "hoe",
  dialog: VILLAGE_FARMER_DIALOG,
};
