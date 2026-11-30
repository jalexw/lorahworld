// watch-captain.ts — the Watch Captain: a tall, stern woman in iron
// armour, her dark hair half up under an iron helmet, a battleaxe in hand.

import { CurrentCharacterAppearanceConfigVersion } from "@/player/CurrentCharacterAppearanceConfigVersion";
import { CHARACTER_HEIGHT_SCALE } from "@/player/character-height";
import type { PlayerAppearanceDefinition } from "@/player/player-appearance-definition";
import { createStarterLoadout } from "@/Equipment/starter-outfit";
import type { INpcTypeDefinition } from "../NpcTypeDefinition";
import { WATCH_CAPTAIN_DIALOG } from "../dialogs/watch-captain";

const APPEARANCE = {
  version: CurrentCharacterAppearanceConfigVersion,
  skinColor: "#8d5a3b",
  bodyType: "female",
  rigStyle: "classic",
  bodyScale: 1.08,
  height: CHARACTER_HEIGHT_SCALE.max,
  eyeColor: "#292524",
  eyeType: "oval",
  eyeSize: 0.9,
  hairStyle: "half_up",
  hairColor: "#1c1917",
  shirtColor: "#7f1d1d",
  pantsColor: "#3f3f46",
  shoeColor: "#27272a",
  hasGlasses: false,
  mouthStyle: "lips",
  smile: 0.1,
  noseStyle: "pointed",
  noseSize: 1,
  chinStyle: "square",
  cheekbones: 0.7,
  earStyle: "round",
  blush: 0,
  freckles: 0,
} as const satisfies PlayerAppearanceDefinition;

export const WATCH_CAPTAIN_NPC_TYPE: INpcTypeDefinition = {
  npc_type_id: "watch_captain",
  display_name: "Watch Captain",
  title: "Keeps the village watch",
  description:
    "The captain of a village's watch stands by its watchtower (or its square), keeping the lamps lit against the night, and asks heroes to put down the undead and the spiders that come with the dark.",
  appearance: APPEARANCE,
  equipment: {
    ...createStarterLoadout(APPEARANCE),
    head: { item_type_id: "iron_helmet" },
    torso: { item_type_id: "iron_cuirass" },
    feet: { item_type_id: "iron_boots" },
  },
  held_item_type_id: "iron_battleaxe",
  dialog: WATCH_CAPTAIN_DIALOG,
};
