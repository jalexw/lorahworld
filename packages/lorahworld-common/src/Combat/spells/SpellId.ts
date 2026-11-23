/**
 * Every spell a character can cast. Adding a spell is a registry entry (in
 * its school's file under `spells/`, plus a projectile type and
 * client-side model if it needs a new one) — the wire protocol is generic:
 * clients send `castSpell` naming the spell id, and the server resolves its
 * cost and behaviour from the registry. A staff casts its own spell and
 * whichever of its school's spells its bearer has learned and bound to it
 * (see `@/ItemAbilities`); a wand does the same, quicker but softer.
 */
export const spellIds = [
  "fireball",
  "waterball",
  "wind_gust",
  "rock_blast",
  "healing_orb",
  "mend",
  "ember_volley",
  "meteor",
  "water_jet",
  "bubble_barrage",
  "zephyr_dart",
  "gale",
  "pebble_spray",
  "boulder_toss",
  "renewal",
  "healing_wave",
  "flower_field",
  // The schools' buffs and grimoire spells
  "inner_fire",
  "hellfire",
  "water_walking",
  "maelstrom",
  "feather_step",
  "waldgose",
  "stoneskin",
  "earthquake",
  "sanctuary",
  // Arcane magic
  "zoltraak",
  "defensive_magic",
  "mana_concealment",
  "sorganeil",
  "catastravia",
  "judradjim",
  // Frost magic
  "ice_shard",
  "frost_nova",
  "ice_lance",
  "glacial_prison",
  "blizzard",
  // Enchantment
  "boon",
  "lumen",
  "haste",
  "clarity",
  "aegis",
  "wayfarers_blessing",
  // More of every kind: a blink, a chain of lightning, a gust that throws
  // mobs back, a drain, a growth spell and a ward of flame
  "blink",
  "chain_lightning",
  "repulse",
  "life_drain",
  "verdant_growth",
  "flame_ward",
  // Breaths and waves, lingering zones, barrages from the sky, a gravity
  // well, a storm step and a hymn: one or two more for every school
  "dragons_breath",
  "wildfire",
  "tidal_wave",
  "fissure",
  "quicksand",
  "gravity_well",
  "starfall",
  "storm_step",
  "entangling_roots",
  "sacred_grove",
  "battle_hymn",
  "hailstorm",
] as const satisfies readonly string[];

export type SpellId = (typeof spellIds)[number];

export function isSpellId(value: unknown): value is SpellId {
  return (
    typeof value === "string" && (spellIds as readonly string[]).includes(value)
  );
}
