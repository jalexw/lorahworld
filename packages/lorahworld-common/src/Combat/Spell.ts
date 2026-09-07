import type {
  ProjectileImpact,
  ProjectileTypeId,
} from "./ServerProjectileState";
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
  "healing_orb",
  "mend",
] as const satisfies readonly string[];

export type SpellId = (typeof spellIds)[number];

export function isSpellId(value: unknown): value is SpellId {
  return (
    typeof value === "string" && (spellIds as readonly string[]).includes(value)
  );
}

/**
 * A spell that launches a projectile along the caster's aim: how it flies
 * and what it does on impact.
 */
export interface SpellProjectileConfig {
  readonly kind: "projectile";
  /** Which projectile this spell launches (picks the client-side model). */
  readonly projectile_type_id: ProjectileTypeId;
  /**
   * What the projectile does to the first entity it strikes — damage it or
   * heal it — and by how much for a caster whose governing stat is at its
   * base value.
   */
  readonly impact: ProjectileImpact;
  /** Flight speed in world units per second (straight-line flight). */
  readonly speed: number;
  /** A projectile that hits nothing fizzles out after this long. */
  readonly lifetime_seconds: number;
  /** Collision radius of the projectile itself. */
  readonly hit_radius: number;
}

/**
 * A spell that restores the caster's own health the moment it is cast. It
 * cannot be cast at full health (the mana is kept), and healing past the
 * maximum is forfeited.
 */
export interface SpellSelfHealConfig {
  readonly kind: "self_heal";
  /** Health restored for a caster whose governing stat is at its base value. */
  readonly heal_amount: number;
}

/**
 * What casting a spell does. Every effect kind is resolved by
 * `GameState/simulation/apply-cast-spell.ts`; the mana cost and cooldown
 * gate is shared by all of them.
 */
export type SpellEffect = SpellProjectileConfig | SpellSelfHealConfig;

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
   * The caster's stat that scales this spell's effect (see
   * `PlayerStats/stat-modifiers.ts`): fire spells grow with Fire Magic,
   * water spells with Water Magic, wind spells with Wind Magic, earth
   * spells with Earth Magic and healing spells with Life Magic. A spell's
   * registry damage or healing is what a caster with that stat at its base
   * value deals or restores.
   */
  readonly governing_stat: PlayerStatId;
  /** Mana spent per cast; a caster below this cannot cast the spell. */
  readonly mana_cost: number;
  /** Minimum time between casts of this spell. */
  readonly cooldown_seconds: number;
  /** What the cast does: launch a projectile, or heal the caster. */
  readonly effect: SpellEffect;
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
    effect: {
      kind: "projectile",
      projectile_type_id: "fireball",
      impact: { kind: "damage", amount: 25 },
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
    effect: {
      kind: "projectile",
      projectile_type_id: "waterball",
      impact: { kind: "damage", amount: 18 },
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
    effect: {
      kind: "projectile",
      projectile_type_id: "wind_gust",
      impact: { kind: "damage", amount: 12 },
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
    effect: {
      kind: "projectile",
      projectile_type_id: "rock_blast",
      impact: { kind: "damage", amount: 40 },
      speed: 18,
      lifetime_seconds: 3.0,
      hit_radius: 0.5,
    },
  },
  healing_orb: {
    spell_id: "healing_orb",
    display_name: "Healing Orb",
    description:
      "Sends a soft orb of life drifting along your aim that mends the first living thing it touches — an ally, or a mob, so aim with care. It never turns back to heal its caster.",
    icon_path: "/spells/healing_orb.png",
    governing_stat: "life_magic",
    mana_cost: 20,
    cooldown_seconds: 1.0,
    effect: {
      kind: "projectile",
      projectile_type_id: "healing_orb",
      impact: { kind: "heal", amount: 20 },
      speed: 22,
      lifetime_seconds: 2.5,
      hit_radius: 0.6,
    },
  },
  mend: {
    spell_id: "mend",
    display_name: "Mend",
    description:
      "Knits your own wounds closed at once. Cannot be cast at full health, and heals no further than your maximum.",
    icon_path: "/spells/mend.png",
    governing_stat: "life_magic",
    mana_cost: 30,
    cooldown_seconds: 2.0,
    effect: {
      kind: "self_heal",
      heal_amount: 30,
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

/**
 * The projectile a spell launches, or `null` for spells that work some other
 * way (a self-heal). A convenience for callers — the wiki, tests — that only
 * care about projectile spells.
 */
export function getSpellProjectile(
  spell: SpellDefinition,
): SpellProjectileConfig | null {
  return spell.effect.kind === "projectile" ? spell.effect : null;
}
