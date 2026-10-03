// hellhound-mob-type.ts
//
// The hellhound: a lean, smouldering hound of the Demon King's kennels,
// loosed in the castle's courtyards. Quicker than a walking player and
// quick to bite again, but thin-skinned — best met with a blade rather
// than outrun. Only ever found in the Demon King's Castle (`spawn_weight`
// 0). Now and then one leaves a haunch of meat. Spread into the
// `MOB_TYPES` registry by `MobType.ts`.

import type { MobTypeDefinition } from "./MobTypeDefinition";

/** How often a slain hellhound leaves meat behind. */
export const HELLHOUND_MEAT_DROP_CHANCE = 0.4 as const satisfies number;

/** Its bulk, low and long (the client's `HellhoundModel` is drawn to match). */
export const HELLHOUND_HIT_RADIUS = 0.6 as const satisfies number;
export const HELLHOUND_HITBOX_CENTER_HEIGHT = 0.6 as const satisfies number;

export const HELLHOUND_MOB_TYPES = {
  hellhound: {
    mob_type_id: "hellhound",
    display_name: "Hellhound",
    temperament: "hostile",
    max_health: 26,
    // Faster than a walking player; a sprint gets away
    move_speed: 7.2,
    wander_speed: 2.4,
    // Pacing its yard, now and then stopping to sniff the air
    wander_idle_chance: 0.25,
    attack_damage: 7,
    attack_range: 1.6,
    attack_cooldown_seconds: 0.8,
    aggro_radius: 15,
    hit_radius: HELLHOUND_HIT_RADIUS,
    hitbox_center_height: HELLHOUND_HITBOX_CENTER_HEIGHT,
    // Never a random spawn: hellhounds guard the Demon King's Castle
    spawn_weight: 0,
    spawns_in: "darkness",
    loot: [{ item_type_id: "meat", chance: HELLHOUND_MEAT_DROP_CHANCE }],
  },
} as const satisfies Record<string, MobTypeDefinition>;
