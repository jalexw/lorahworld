import type { ProjectileTypeId } from "./ServerProjectileState";
import type { PlayerStatId } from "@/PlayerStats/PlayerStatId";

/**
 * Every spell a character can cast. Adding a spell is a registry entry here
 * (plus a projectile type and client-side model if it needs a new one) — the
 * wire protocol is generic: clients send `castSpell` naming the spell id, and
 * the server resolves its cost and behaviour from {@link SPELLS}.
 */
export const spellIds = [
  "fireball",
  "waterball",
  "wind_gust",
  "rock_blast",
] as const satisfies readonly string[];

export type SpellId = (typeof spellIds)[number];

export function isSpellId(value: unknown): value is SpellId {
  return (
    typeof value === "string" && (spellIds as readonly string[]).includes(value)
  );
}

/** How a spell's projectile flies and what it does on impact. */
export interface SpellProjectileConfig {
  /** Which projectile this spell launches (picks the client-side model). */
  readonly projectile_type_id: ProjectileTypeId;
  /** Damage dealt to the first entity the projectile strikes. */
  readonly damage: number;
  /** Flight speed in world units per second (straight-line flight). */
  readonly speed: number;
  /** A projectile that hits nothing fizzles out after this long. */
  readonly lifetime_seconds: number;
  /** Collision radius of the projectile itself. */
  readonly hit_radius: number;
}

export interface SpellDefinition {
  readonly spell_id: SpellId;
  readonly display_name: string;
  readonly description: string;
  /**
   * Public asset path (relative to the client's web root) of the pixel art
   * icon representing this spell, the way an item type carries its own
   * `icon_path`.
   */
  readonly icon_path: string;
  /**
   * The caster's stat that scales this spell's damage (see
   * `PlayerStats/stat-modifiers.ts`): fire spells grow with Fire Magic,
   * water spells with Water Magic, wind spells with Wind Magic and earth
   * spells with Earth Magic. A spell's registry `damage` is what a caster
   * with that stat at its base value deals.
   */
  readonly governing_stat: PlayerStatId;
  /** Mana spent per cast; a caster below this cannot cast the spell. */
  readonly mana_cost: number;
  /** Minimum time between casts of this spell. */
  readonly cooldown_seconds: number;
  /**
   * Every spell currently launches a projectile. Spells that work some other
   * way (self-buffs, area effects) would make this optional and carry their
   * own config alongside it.
   */
  readonly projectile: SpellProjectileConfig;
}

export const SPELLS: Record<SpellId, SpellDefinition> = {
  fireball: {
    spell_id: "fireball",
    display_name: "Fireball",
    description: "Hurls a ball of fire that bursts on the first thing it hits.",
    icon_path: "/spells/fireball.png",
    governing_stat: "fire_magic",
    mana_cost: 25,
    cooldown_seconds: 1.0,
    projectile: {
      projectile_type_id: "fireball",
      damage: 25,
      speed: 25,
      lifetime_seconds: 2.5,
      hit_radius: 0.45,
    },
  },
  waterball: {
    spell_id: "waterball",
    display_name: "Waterball",
    description:
      "Flings a sphere of water that splashes apart on the first thing it hits. Cheaper and quicker than a fireball, but it hits softer.",
    icon_path: "/spells/waterball.png",
    governing_stat: "water_magic",
    mana_cost: 18,
    cooldown_seconds: 0.75,
    projectile: {
      projectile_type_id: "waterball",
      damage: 18,
      speed: 30,
      lifetime_seconds: 2.5,
      hit_radius: 0.45,
    },
  },
  wind_gust: {
    spell_id: "wind_gust",
    display_name: "Wind Gust",
    description:
      "Looses a whirling gust of air that scatters on the first thing it hits. The cheapest and fastest of the spells, and the lightest hitting.",
    icon_path: "/spells/wind_gust.png",
    governing_stat: "wind_magic",
    mana_cost: 12,
    cooldown_seconds: 0.5,
    projectile: {
      projectile_type_id: "wind_gust",
      damage: 12,
      speed: 40,
      lifetime_seconds: 2.0,
      hit_radius: 0.55,
    },
  },
  rock_blast: {
    spell_id: "rock_blast",
    display_name: "Rock Blast",
    description:
      "Hurls a jagged boulder that shatters on the first thing it hits. Slow to fly and slow to recast, but nothing else hits as hard.",
    icon_path: "/spells/rock_blast.png",
    governing_stat: "earth_magic",
    mana_cost: 35,
    cooldown_seconds: 1.5,
    projectile: {
      projectile_type_id: "rock_blast",
      damage: 40,
      speed: 18,
      lifetime_seconds: 3.0,
      hit_radius: 0.5,
    },
  },
};

export function getSpellDefinition(spell_id: SpellId): SpellDefinition {
  const definition: SpellDefinition | undefined = SPELLS[spell_id];
  if (!definition) {
    throw new Error(`Unknown spell: '${String(spell_id)}'`);
  }
  return definition;
}

export function listSpellDefinitions(): readonly SpellDefinition[] {
  return spellIds.map((spell_id) => getSpellDefinition(spell_id));
}
