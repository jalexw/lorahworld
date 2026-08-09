import type { ProjectileTypeId } from "./ServerProjectileState";

/**
 * Every spell a character can cast. Adding a spell is a registry entry here
 * (plus a projectile type and client-side model if it needs a new one) — the
 * wire protocol is generic: clients send `castSpell` naming the spell id, and
 * the server resolves its cost and behaviour from {@link SPELLS}.
 */
export const spellIds = ["fireball"] as const satisfies readonly string[];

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
