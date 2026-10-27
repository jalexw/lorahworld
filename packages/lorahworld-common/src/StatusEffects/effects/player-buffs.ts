// The status effects spells (and potions) lay on players: what each
// changes while it lasts. Movement effects reach client prediction (`movement-effects.ts`);
// the rest are read by the server where damage, mana and mob sight are
// resolved (`combat-effects.ts`).

import type { StatusEffectDefinition } from "../StatusEffectDefinition";
import type { StatusEffectId } from "../StatusEffectId";

export const PLAYER_BUFF_STATUS_EFFECTS = {
  haste: {
    effect_id: "haste",
    display_name: "Haste",
    description: "Your feet are quickened: you walk, run and sprint faster.",
    icon_path: "/effects/haste.png",
    target: "player",
    magnitude: { format: "percent_bonus", label: "Movement speed", default: 0.35 },
  },
  water_walking: {
    effect_id: "water_walking",
    display_name: "Water Walking",
    description:
      "Open water bears you up like solid ground: walk, run and jump across lakes and seas without sinking. Take care where you are standing when it wears off.",
    icon_path: "/effects/water_walking.png",
    target: "player",
    magnitude: null,
  },
  featherfall: {
    effect_id: "featherfall",
    display_name: "Featherfall",
    description: "You jump higher and drift back down as gently as a feather.",
    icon_path: "/effects/featherfall.png",
    target: "player",
    magnitude: { format: "percent_bonus", label: "Jump strength", default: 0.3 },
  },
  barrier: {
    effect_id: "barrier",
    display_name: "Barrier",
    description:
      "A shell of defensive magic soaks up the damage of the hits you take until it breaks or fades.",
    icon_path: "/effects/barrier.png",
    target: "player",
    magnitude: { format: "points", label: "Damage absorbed", default: 40 },
  },
  stoneskin: {
    effect_id: "stoneskin",
    display_name: "Stoneskin",
    description: "Your skin turns hard as granite: every hit you take is softened.",
    icon_path: "/effects/stoneskin.png",
    target: "player",
    magnitude: { format: "percent_reduction", label: "Damage taken", default: 0.35 },
  },
  empowered: {
    effect_id: "empowered",
    display_name: "Empowered",
    description:
      "Power burns in you: every blow you strike, spell you hurl and arrow you loose hits harder.",
    icon_path: "/effects/empowered.png",
    target: "player",
    magnitude: { format: "percent_bonus", label: "Damage dealt", default: 0.25 },
  },
  clarity: {
    effect_id: "clarity",
    display_name: "Clarity",
    description: "Your mind is still and clear: mana flows back to you far faster.",
    icon_path: "/effects/clarity.png",
    target: "player",
    magnitude: { format: "percent_bonus", label: "Mana regeneration", default: 2 },
  },
  concealed: {
    effect_id: "concealed",
    display_name: "Concealed",
    description:
      "Your mana is hidden: monsters cannot sense you and pay you no mind — until you strike one, which gives you away.",
    icon_path: "/effects/concealed.png",
    target: "player",
    magnitude: null,
  },
  flame_ward: {
    effect_id: "flame_ward",
    display_name: "Flame Ward",
    description:
      "Wreathed in flame: anything that strikes you in melee is burned for it and set alight.",
    icon_path: "/effects/flame_ward.png",
    target: "player",
    magnitude: { format: "points", label: "Damage returned", default: 8 },
  },
  lumen: {
    effect_id: "lumen",
    display_name: "Lumen",
    description: "A mote of light floats at your shoulder, lighting the dark around you.",
    icon_path: "/effects/lumen.png",
    target: "player",
    magnitude: null,
  },
  water_breathing: {
    effect_id: "water_breathing",
    display_name: "Water Breathing",
    description:
      "You breathe water as easily as air: your breath never runs short under water, so you cannot drown.",
    icon_path: "/effects/water_breathing.png",
    target: "player",
    magnitude: null,
  },
} as const satisfies Partial<Record<StatusEffectId, StatusEffectDefinition>>;
