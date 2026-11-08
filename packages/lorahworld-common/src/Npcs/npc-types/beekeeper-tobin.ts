// beekeeper-tobin.ts — Old Tobin, the beekeeper at the apiary: a stooped,
// bald old man under a straw hat, in a honey-yellow shirt.

import { CurrentCharacterAppearanceConfigVersion } from "@/player/CurrentCharacterAppearanceConfigVersion";
import type { PlayerAppearanceDefinition } from "@/player/player-appearance-definition";
import { createStarterLoadout } from "@/Equipment/starter-outfit";
import type { INpcTypeDefinition } from "../NpcTypeDefinition";
import { BEEKEEPER_TOBIN_DIALOG } from "../dialogs/beekeeper-tobin";

const APPEARANCE = {
  version: CurrentCharacterAppearanceConfigVersion,
  skinColor: "#d9a383",
  bodyType: "male",
  rigStyle: "classic",
  bodyScale: 1.05,
  height: 0.92,
  eyeColor: "#5b4636",
  eyeType: "sleepy",
  eyeSize: 0.9,
  hairStyle: "bald",
  hairColor: "#d8d4cc",
  shirtColor: "#e9b44c",
  pantsColor: "#5a3d22",
  shoeColor: "#6b4226",
  hasGlasses: false,
  mouthStyle: "grin",
  smile: 1,
  noseStyle: "broad",
  noseSize: 1.2,
  chinStyle: "round",
  earStyle: "round",
  blush: 0.8,
  freckles: 0.3,
} as const satisfies PlayerAppearanceDefinition;

export const BEEKEEPER_TOBIN_NPC_TYPE: INpcTypeDefinition = {
  npc_type_id: "beekeeper_tobin",
  display_name: "Old Tobin",
  title: "Beekeeper",
  description: "The village's beekeeper, who tends the apiary north of the square and has honey to spare for a hero.",
  appearance: APPEARANCE,
  equipment: {
    ...createStarterLoadout(APPEARANCE),
    head: { item_type_id: "straw_hat" },
    legs: { item_type_id: "leather_trousers" },
    feet: { item_type_id: "leather_boots" },
  },
  dialog: BEEKEEPER_TOBIN_DIALOG,
};
