import type {
  ProjectileImpact,
  ProjectileTypeId,
} from "../ServerProjectileState";
import type { FlowerBlockType } from "@/Blocks/flower-block-types";
import type { PlayerStatId } from "@/PlayerStats/PlayerStatId";
import type { SkillTreeId } from "@/SkillTrees/SkillTreeId";
import type { SpellId } from "./SpellId";
import type { IStatusEffectGrant } from "@/StatusEffects/StatusEffectGrant";

/**
 * A spell that launches projectiles along the caster's aim: how they fly
 * and what they do on impact.
 */
export interface SpellProjectileConfig {
  readonly kind: "projectile";
  /** Which projectile this spell launches (picks the client-side model). */
  readonly projectile_type_id: ProjectileTypeId;
  /**
   * What each projectile does to the first entity it strikes — damage it
   * or heal it — and by how much for a caster whose governing stat is at
   * its base value.
   */
  readonly impact: ProjectileImpact;
  /** Flight speed in world units per second. */
  readonly speed: number;
  /** A projectile that hits nothing fizzles out after this long. */
  readonly lifetime_seconds: number;
  /** Collision radius of the projectile itself. */
  readonly hit_radius: number;
  /**
   * How many projectiles one cast looses (default 1): more are fanned
   * evenly across `spread_radians` of yaw, centred on the aim.
   */
  readonly count?: number;
  /** The whole width of a multi-projectile fan. */
  readonly spread_radians?: number;
  /**
   * Downward pull in units per second squared (default 0: dead straight),
   * so a heavy spell arcs like an arrow.
   */
  readonly gravity?: number;
  /**
   * How big the client draws the projectile type's model (default 1): an
   * ember is a small fireball, a meteor a huge one.
   */
  readonly scale?: number;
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
 * A spell that starts mending the caster over time — the same health
 * regeneration effect food starts, stacking with it — rather than at once.
 * Like a self-heal it cannot be cast at full health.
 */
export interface SpellSelfRegenConfig {
  readonly kind: "self_regen";
  /** Health restored in all, for a caster whose governing stat is at its base value. */
  readonly heal_amount: number;
  /** How long the healing takes to pay out. */
  readonly duration_seconds: number;
}

/**
 * A spell that makes flowers spring up from the grass around the caster:
 * placed on the block grid like planted flowers (and picked like them), a
 * few kinds to a field, each grown in its own clump. It cannot be cast
 * where no open, level grass lies within reach (the mana is kept).
 */
export interface SpellFlowerFieldConfig {
  readonly kind: "flower_field";
  /**
   * How far the field spreads: every grass cell whose centre lies within
   * this many blocks of the caster (horizontally, and no further above or
   * below them) may bloom.
   */
  readonly radius: number;
  /** The most flowers one cast plants — fewer where the grass runs out. */
  readonly max_flowers: number;
  /** How many kinds of flower one field mixes, each in its own clump. */
  readonly clumps: number;
  /** The flowers a field may grow, a few picked at random each cast. */
  readonly flowers: readonly FlowerBlockType[];
}

/**
 * A spell that lays status effects on the caster alone (see
 * `@/StatusEffects`): a barrier, stoneskin, haste. Recasting one already
 * on refreshes it.
 */
export interface SpellSelfBuffConfig {
  readonly kind: "self_buff";
  readonly effects: readonly IStatusEffectGrant[];
}

/**
 * A spell that lays status effects on the caster and every other living
 * player within `radius` of them — a whole party walks on water, or is
 * quickened, at once.
 */
export interface SpellAuraBuffConfig {
  readonly kind: "aura_buff";
  readonly radius: number;
  readonly effects: readonly IStatusEffectGrant[];
}

/**
 * A spell that starts mending the caster and every other living player
 * within `radius` of them over time (the health regeneration food starts,
 * stacking with it). Cannot be cast when nobody in reach is hurt.
 */
export interface SpellAuraHealConfig {
  readonly kind: "aura_heal";
  readonly radius: number;
  /** Health restored to each, in all, for a caster whose governing stat is at its base value. */
  readonly heal_amount: number;
  readonly duration_seconds: number;
}

/**
 * A spell that strikes every mob within `radius` of a point at once: where
 * the caster's aim first meets a mob, a wall or the ground within `range`
 * (`target: "aim"` — lightning called down, hellfire summoned), or the
 * caster's own feet (`target: "caster"` — a quake, a nova of frost). It
 * wounds mobs only, never players, and may lay debuffs on everything it
 * strikes.
 */
export interface SpellAreaStrikeConfig {
  readonly kind: "area_strike";
  readonly target: "aim" | "caster";
  /** How far along the aim the strike can land (0 for one at the caster). */
  readonly range: number;
  readonly radius: number;
  /** Damage to each mob struck, for a caster whose governing stat is at its base value. */
  readonly damage: number;
  /** Debuffs laid on every mob struck. */
  readonly effects?: readonly IStatusEffectGrant[];
}

/**
 * What casting a spell does. Every effect kind is resolved by
 * `GameState/simulation/apply-cast-spell.ts`; the mana cost and cooldown
 * gate is shared by all of them.
 */
export type SpellEffect =
  | SpellProjectileConfig
  | SpellSelfHealConfig
  | SpellSelfRegenConfig
  | SpellFlowerFieldConfig
  | SpellSelfBuffConfig
  | SpellAuraBuffConfig
  | SpellAuraHealConfig
  | SpellAreaStrikeConfig;

export type SpellEffectKind = SpellEffect["kind"];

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
  /**
   * The school's skill tree: casting the spell trains it (a hit on a mob,
   * or health restored to a player) and its passive skills tune the spell
   * (`Combat/spell-modifiers.ts`).
   */
  readonly skill_tree_id: SkillTreeId;
  /** Mana spent per cast; a caster below this cannot cast the spell. */
  readonly mana_cost: number;
  /**
   * Minimum time before the caster can cast again — this spell or any
   * other (every spell shares the cast cooldown).
   */
  readonly cooldown_seconds: number;
  /**
   * For a spell too strong to keep up (a buff, a great strike): how long
   * before *this* spell can be cast again, on top of the shared cooldown.
   * Other spells are castable as soon as the shared cooldown runs out.
   * Omitted: only the shared cooldown applies.
   */
  readonly recast_seconds?: number;

  /**
   * What the cast does: launch projectiles, heal the caster (at once or
   * over time), grow flowers, lay buffs on the caster or a party, mend a
   * party, or strike every mob round a point.
   */
  readonly effect: SpellEffect;
}
