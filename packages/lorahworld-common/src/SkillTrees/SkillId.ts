/**
 * Every skill in every tree. Ids are unique across trees (each definition
 * names the tree it belongs to) and are persisted with the character's
 * progress — and, for abilities, on the weapons they are bound to — so
 * never rename or remove one.
 */
export const skillIds = [
  // Archery
  "steady_draw",
  "honed_arrowheads",
  "far_shot",
  "fletchers_thrift",
  "deadeye",
  "sharpshooter",
  "volley",
  // Swordsmanship
  "honed_edge",
  "swift_blade",
  "thrust",
  "crushing_blow",
  "footwork",
  "whirlwind",
  // Axemanship
  "heavy_head",
  "practiced_swing",
  "reaping_sweep",
  "sunder",
  "long_haft",
  "earthshaker",
  // Fire magic
  "kindling",
  "smoldering_focus",
  "ember_volley",
  "quickfire",
  "meteor",
  // Water magic
  "tidecaller",
  "still_waters",
  "water_jet",
  "flowing_form",
  "bubble_barrage",
  // Wind magic
  "sharp_winds",
  "calm_breath",
  "zephyr_dart",
  "tailwind",
  "gale",
  // Earth magic
  "bedrock_might",
  "grounded_focus",
  "pebble_spray",
  "rooted_rhythm",
  "boulder_toss",
  // Life magic
  "soothing_touch",
  "serene_focus",
  "renewal",
  "swift_grace",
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
  "killing_magic",
  "mana_control",
  "rapid_incantation",
  "mana_concealment",
  "sorganeil",
  "catastravia",
  "judradjim",
  // Frost magic
  "bitter_cold",
  "frozen_focus",
  "ice_lance",
  "lingering_frost",
  "winters_patience",
  "glacial_prison",
  "blizzard",
  // Enchantment
  "lasting_enchantments",
  "haste",
  "efficient_weaving",
  "clarity",
  "deft_weaving",
  "aegis",
  "wayfarers_blessing",
  // More spells for the schools
  "flame_ward",
  "repulse",
  "chain_lightning",
  "life_drain",
  "verdant_growth",
  "blink",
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
  // Stamina
  "endurance",
  "vigor",
  "marathoner",
  "hearty_appetite",
  "hardy",
  "unbreakable",
  // Botany
  "green_thumb",
  "beekeeper",
  "seed_saver",
  "bountiful_harvest",
  "apiarist",
  "harvest_moon",
  // Alchemy
  "potent_brews",
  "lasting_tinctures",
  "concentrated_draughts",
  "bountiful_brewing",
  "enduring_elixirs",
  "philosophers_touch",
  // Fishing
  "patient_angler",
  "quick_reflexes",
  "lucky_lure",
  "bountiful_catch",
  "steady_line",
  "old_salt",
] as const satisfies readonly string[];

export type SkillId = (typeof skillIds)[number];

export function isSkillId(value: unknown): value is SkillId {
  return (
    typeof value === "string" && (skillIds as readonly string[]).includes(value)
  );
}
