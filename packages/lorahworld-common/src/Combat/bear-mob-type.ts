// bear-mob-type.ts
//
// The bear: an animal, but no prey. It roams the countryside by day with
// the deer and the rabbits — ambling, stopping to root about — and charges
// anyone who strays too close, faster than a player walks (a sprint gets
// away). It is hostile, so a peaceful world has none, but it comes out in
// daylight rather than with the monsters of the dark. Rare — a sliver of
// the daylight spawn roll, and never more than `BEAR_MAX_PER_WORLD` at once
// — and the meatiest kill there is. Comes in four coats.
// Spread into the `MOB_TYPES` registry by `MobType.ts`.

import type {
  IMobVariantDefinition,
  MobTypeDefinition,
} from "./MobTypeDefinition";

/** The most bears the ambient spawner lets a world hold at once. */
export const BEAR_MAX_PER_WORLD = 2 as const satisfies number;

/** How much meat a slain bear drops. */
export const BEAR_MEAT_DROP_RANGE = [2, 4] as const satisfies readonly [
  number,
  number,
];

/**
 * The coats a bear comes in, the first (brown) the default; now and then
 * a white one — a spirit bear.
 */
export const BEAR_VARIANTS = [
  { variant_id: "brown", display_name: "Brown", spawn_weight: 6 },
  { variant_id: "black", display_name: "Black", spawn_weight: 4 },
  { variant_id: "cinnamon", display_name: "Cinnamon", spawn_weight: 2 },
  { variant_id: "white", display_name: "White", spawn_weight: 1 },
] as const satisfies readonly IMobVariantDefinition[];
export type BearVariantId = (typeof BEAR_VARIANTS)[number]["variant_id"];

export const BEAR_MOB_TYPES = {
  bear: {
    mob_type_id: "bear",
    display_name: "Bear",
    temperament: "hostile",
    max_health: 70,
    // Outruns a walking player, never a sprinting one
    move_speed: 7,
    wander_speed: 1.4,
    // Stops to root about, like the grazing animals it roams with
    wander_idle_chance: 0.4,
    attack_damage: 15,
    // A long reach: the swipe comes from a big animal
    attack_range: 2.2,
    attack_cooldown_seconds: 1.6,
    // It minds its own business until you are close
    aggro_radius: 9,
    // Its bulk, from the paws to the shoulder hump (the client's
    // `BearModel` is drawn to match)
    hit_radius: 0.85,
    hitbox_center_height: 0.85,
    // Against the deer (2) and the rabbits (3): about one daytime roll in
    // six — fewer where a biome's own animals (sheep, goats, penguins,
    // camels, turkeys) join the roll on their ground
    spawn_weight: 1,
    max_per_world: BEAR_MAX_PER_WORLD,
    spawns_in: "daylight",
    variants: BEAR_VARIANTS,
    loot: [{ item_type_id: "meat", chance: 1, quantity: BEAR_MEAT_DROP_RANGE }],
  },
} as const satisfies Record<string, MobTypeDefinition>;
