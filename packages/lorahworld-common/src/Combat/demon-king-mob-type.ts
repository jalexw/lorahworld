// demon-king-mob-type.ts
//
// The Demon King: lord of the castle that bears his name, waiting before
// his throne. A horned giant in a crown of black iron, he hurls great
// meteors of hellfire at anyone across his throne room — and anyone who
// closes in to strike him meets his cleaver instead, for he never backs
// away (`ranged_attack.melee`). The castle's boss: slaying him is all its
// objective asks, and the way out opens where he stood. Only ever found
// in the Demon King's Castle (`spawn_weight` 0). He always leaves his fire
// staff, and often his blade. Spread into the `MOB_TYPES` registry by
// `MobType.ts`.

import type { MobTypeDefinition } from "./MobTypeDefinition";

/** How often the Demon King's sword survives him (his staff always does). */
export const DEMON_KING_IRON_SWORD_DROP_CHANCE = 0.5 as const satisfies number;

/**
 * His bulk, from his hooves to his crown, and the height his meteors leave
 * from (his raised hand) — the client's `DemonKingModel` is drawn to match.
 */
export const DEMON_KING_HIT_RADIUS = 1.1 as const satisfies number;
export const DEMON_KING_HITBOX_CENTER_HEIGHT = 1.7 as const satisfies number;
export const DEMON_KING_CAST_HEIGHT = 2.9 as const satisfies number;

export const DEMON_KING_MOB_TYPES = {
  demon_king: {
    mob_type_id: "demon_king",
    display_name: "Demon King",
    temperament: "hostile",
    max_health: 420,
    move_speed: 3.6,
    wander_speed: 1,
    // Holding court: he mostly stands before his throne
    wander_idle_chance: 0.7,
    // The damage his meteors carry (unscaled by any stat)
    attack_damage: 24,
    // How far he will hurl one
    attack_range: 18,
    attack_cooldown_seconds: 2.2,
    aggro_radius: 20,
    hit_radius: DEMON_KING_HIT_RADIUS,
    hitbox_center_height: DEMON_KING_HITBOX_CENTER_HEIGHT,
    // Never a random spawn: he only ever sits his throne
    spawn_weight: 0,
    spawns_in: "darkness",
    ranged_attack: {
      spell_id: "meteor",
      cast_height: DEMON_KING_CAST_HEIGHT,
      // He gives no ground...
      keep_distance: 0,
      // ...and cleaves whoever comes within reach of his blade
      melee: { range: 3, damage: 30 },
    },
    loot: [
      { item_type_id: "fire_staff", chance: 1 },
      { item_type_id: "iron_sword", chance: DEMON_KING_IRON_SWORD_DROP_CHANCE },
    ],
  },
} as const satisfies Record<string, MobTypeDefinition>;
