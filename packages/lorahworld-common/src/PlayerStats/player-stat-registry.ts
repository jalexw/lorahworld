import type { PlayerStatDefinition } from "./PlayerStatDefinition";
import { playerStatIds, type PlayerStatId } from "./PlayerStatId";

/**
 * The neutral value of every stat. The modifier formulas are ratios against
 * this, so a stat of `2 * PLAYER_STAT_BASE_VALUE` doubles whatever it
 * governs and half of it halves it.
 */
export const PLAYER_STAT_BASE_VALUE = 10 as const satisfies number;

/**
 * Stats are clamped into this range wherever they are set, so a stat can
 * never reach zero (which would make its ratio against the base degenerate:
 * no damage dealt, infinite damage taken, a player who cannot move).
 */
export const PLAYER_STAT_MIN_VALUE = 1 as const satisfies number;
export const PLAYER_STAT_MAX_VALUE = 100 as const satisfies number;

/** Every stat in the game, keyed by its {@link PlayerStatId}. */
export const PLAYER_STATS: Record<PlayerStatId, PlayerStatDefinition> = {
  attack: {
    stat_id: "attack",
    display_name: "Attack",
    description: "Scales the damage of melee swings.",
    category: "combat",
    base_value: PLAYER_STAT_BASE_VALUE,
  },
  defense: {
    stat_id: "defense",
    display_name: "Defense",
    description:
      "Shrinks every hit taken — from mobs, other players' swings and spells alike.",
    category: "combat",
    base_value: PLAYER_STAT_BASE_VALUE,
  },
  speed: {
    stat_id: "speed",
    display_name: "Speed",
    description: "Scales how hard the character pushes off the ground, and so how fast they run.",
    category: "body",
    base_value: PLAYER_STAT_BASE_VALUE,
  },
  stamina: {
    stat_id: "stamina",
    display_name: "Stamina",
    description: "Scales maximum health and how long you can sprint.",
    category: "body",
    base_value: PLAYER_STAT_BASE_VALUE,
  },
  fire_magic: {
    stat_id: "fire_magic",
    display_name: "Fire Magic",
    description: "Scales the damage of fire spells.",
    category: "magic",
    base_value: PLAYER_STAT_BASE_VALUE,
  },
  water_magic: {
    stat_id: "water_magic",
    display_name: "Water Magic",
    description: "Scales the damage of water spells.",
    category: "magic",
    base_value: PLAYER_STAT_BASE_VALUE,
  },
  wind_magic: {
    stat_id: "wind_magic",
    display_name: "Wind Magic",
    description: "Scales the damage of wind spells.",
    category: "magic",
    base_value: PLAYER_STAT_BASE_VALUE,
  },
  earth_magic: {
    stat_id: "earth_magic",
    display_name: "Earth Magic",
    description: "Scales the damage of earth spells.",
    category: "magic",
    base_value: PLAYER_STAT_BASE_VALUE,
  },
  life_magic: {
    stat_id: "life_magic",
    display_name: "Life Magic",
    description: "Scales the healing of life spells.",
    category: "magic",
    base_value: PLAYER_STAT_BASE_VALUE,
  },
  arcane_magic: {
    stat_id: "arcane_magic",
    display_name: "Arcane Magic",
    description:
      "Scales the damage of arcane spells — the ordinary magic every mage of the continent studies.",
    category: "magic",
    base_value: PLAYER_STAT_BASE_VALUE,
  },
  frost_magic: {
    stat_id: "frost_magic",
    display_name: "Frost Magic",
    description: "Scales the damage of frost spells.",
    category: "magic",
    base_value: PLAYER_STAT_BASE_VALUE,
  },
  enchantment: {
    stat_id: "enchantment",
    display_name: "Enchantment",
    description: "Scales how long the enchantments of enchantment spells last.",
    category: "magic",
    base_value: PLAYER_STAT_BASE_VALUE,
  },
};

export function getPlayerStatDefinition(
  stat_id: PlayerStatId,
): PlayerStatDefinition {
  const definition: PlayerStatDefinition | undefined = PLAYER_STATS[stat_id];
  if (!definition) {
    throw new Error(`Unknown player stat: '${String(stat_id)}'`);
  }
  return definition;
}

export function listPlayerStatDefinitions(): readonly PlayerStatDefinition[] {
  return playerStatIds.map((stat_id) => getPlayerStatDefinition(stat_id));
}
