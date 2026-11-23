// The status effects spells lay on mobs, read by the mob simulation
// (`combat-effects.ts`): held fast, slowed by cold, set alight, or bogged
// down in mud and sand.

import type { StatusEffectDefinition } from "../StatusEffectDefinition";
import type { StatusEffectId } from "../StatusEffectId";

export const MOB_DEBUFF_STATUS_EFFECTS = {
  bound: {
    effect_id: "bound",
    display_name: "Bound",
    description:
      "Held fast by magic: it cannot move, attack or flee until the binding fades.",
    icon_path: "/effects/bound.png",
    target: "mob",
    magnitude: null,
  },
  chilled: {
    effect_id: "chilled",
    display_name: "Chilled",
    description: "Numbed by the cold: it moves sluggishly until it thaws.",
    icon_path: "/effects/chilled.png",
    target: "mob",
    magnitude: { format: "percent_reduction", label: "Movement speed", default: 0.45 },
  },
  burning: {
    effect_id: "burning",
    display_name: "Burning",
    description:
      "Set alight: it takes damage every moment until the flames die down, credited to whoever lit them.",
    icon_path: "/effects/burning.png",
    target: "mob",
    magnitude: { format: "points_per_second", label: "Damage", default: 6 },
  },
  mired: {
    effect_id: "mired",
    display_name: "Mired",
    description:
      "Sunk to the knees in mud or sucking sand: it drags itself along until it pulls free. Slows on top of a chill.",
    icon_path: "/effects/mired.png",
    target: "mob",
    magnitude: { format: "percent_reduction", label: "Movement speed", default: 0.5 },
  },
} as const satisfies Partial<Record<StatusEffectId, StatusEffectDefinition>>;
