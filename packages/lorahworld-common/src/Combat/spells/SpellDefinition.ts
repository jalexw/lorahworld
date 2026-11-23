import type { PlayerStatId } from "@/PlayerStats/PlayerStatId";
import type { SkillTreeId } from "@/SkillTrees/SkillTreeId";
import type { SpellId } from "./SpellId";
import type { SpellEffect } from "./SpellEffect";

export type {
  SpellProjectileConfig,
  SpellSelfHealConfig,
  SpellSelfRegenConfig,
  SpellFlowerFieldConfig,
  SpellSelfBuffConfig,
  SpellAuraBuffConfig,
  SpellAuraHealConfig,
  SpellAreaStrikeConfig,
  SpellChainStrikeConfig,
  SpellBlinkConfig,
  SpellGrowCropsConfig,
  SpellPathStrike,
  SpellConeStrikeConfig,
  SpellZoneConfig,
  SpellSkyBarrageConfig,
  SpellEffect,
  SpellEffectKind,
} from "./SpellEffect";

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
   * party, strike every mob round a point or in a cone, lay a lingering
   * zone, or call projectiles down from the sky.
   */
  readonly effect: SpellEffect;
}
