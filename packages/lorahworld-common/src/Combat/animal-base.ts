// animal-base.ts
//
// The fields every passive animal shares — the deer, rabbits and turkeys
// (`animal-mob-types.ts`) and the animals of their own biomes (sheep,
// mountain goats, penguins, camels: one file each) — spread into each
// entry so the only numbers an animal states are its own.

import type { MobTypeDefinition } from "./MobTypeDefinition";

/** No attack, no aggression, daylight spawns. */
export const ANIMAL_BASE = {
  temperament: "passive",
  attack_damage: 0,
  attack_range: 0,
  // Never used — a passive mob never attacks — but kept positive so
  // anything dividing by it stays finite
  attack_cooldown_seconds: 1,
  aggro_radius: 0,
  spawns_in: "daylight",
} as const satisfies Partial<MobTypeDefinition>;
