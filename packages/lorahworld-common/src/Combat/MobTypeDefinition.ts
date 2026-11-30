// MobTypeDefinition.ts
//
// The shape of a mob type registry entry (`MobType.ts` holds the registry
// itself, `animal-mob-types.ts` and its neighbours the animals): the mob type ids, the
// temperaments and spawn lights, and every stat a mob type carries.

import type { IMobFleeceDefinition } from "./mob-fleece";
import type { SpellId } from "./Spell";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { PlayerAppearanceDefinition } from "@/player/player-appearance-definition";
import type { EquipmentLoadout } from "@/Equipment/EquipmentLoadout";
import type { IItemDropEntry } from "@/Inventory/item-drops";
import type { TerrainType } from "@/Terrain";

export const mobTypeIds = [
  "slime",
  "imp",
  "goblin",
  "evil_wizard",
  "deer",
  "rabbit",
  "bear",
  "turkey",
  "skeleton",
  "cave_spider",
  "broodmother",
  "wraith",
  "stone_golem",
  "hellhound",
  "dread_knight",
  "demon_king",
  "sheep",
  "mountain_goat",
  "penguin",
  "camel",
  "training_dummy",
] as const satisfies readonly string[];

export type MobTypeId = (typeof mobTypeIds)[number];

export function isMobTypeId(value: unknown): value is MobTypeId {
  return (
    typeof value === "string" && (mobTypeIds as readonly string[]).includes(value)
  );
}

/**
 * How a mob treats players. `hostile` mobs chase down anyone inside their
 * aggro radius and attack them; `passive` ones (animals) never attack, and
 * run from whatever hurts them for `MOB_FLEE_SECONDS`.
 */
export const mobTemperaments = [
  "hostile",
  "passive",
] as const satisfies readonly string[];
export type MobTemperament = (typeof mobTemperaments)[number];

/**
 * When the world's ambient spawner may put a mob out: `darkness` (night, a
 * dark enough storm, a cavern at any hour) or `daylight` (the rest of the
 * time). See `isWorldDark` in `@/Atmosphere/world-light`.
 */
export const mobSpawnLights = [
  "darkness",
  "daylight",
] as const satisfies readonly string[];
export type MobSpawnLight = (typeof mobSpawnLights)[number];

/**
 * One look a mob type comes in — a grey rabbit, a black bear. Purely
 * cosmetic: stats, AI and hitbox all come from the type. The server rolls
 * one by weight when the mob spawns and stamps its id on the mob (see
 * `mob-variants.ts`); the client's model for the type picks its palette by
 * it.
 */
export interface IMobVariantDefinition {
  /** Unique within its mob type: lowercase snake_case (`MOB_VARIANT_ID_PATTERN`). */
  readonly variant_id: string;
  /** What the wiki calls it ("Black"). */
  readonly display_name: string;
  /** Relative chance a freshly spawned mob of the type wears this variant. */
  readonly spawn_weight: number;
}

/**
 * A mob that fights at range: instead of a melee swing, an attack launches
 * the named spell's projectile at the target (flying, bursting and drawn
 * exactly like a player's cast of it), carrying the mob's `attack_damage`.
 * The mob closes to its `attack_range`, then holds off — and backs away
 * from anyone closer than `keep_distance`, so it is never a sitting duck
 * for a melee rush. A mob with a `melee` reach fights hand to hand as
 * well: anyone within it is struck by a swing (for the melee damage)
 * instead of a projectile.
 */
export interface IMobRangedAttack {
  /** The spell whose projectile the mob launches (must be a projectile spell). */
  readonly spell_id: SpellId;
  /** Height above the mob's feet its projectiles leave from. */
  readonly cast_height: number;
  /** Closer than this and the mob retreats to keep its distance (0: never). */
  readonly keep_distance: number;
  /** Within `range` the mob swings for `damage` instead of firing. */
  readonly melee?: { readonly range: number; readonly damage: number };
}

export interface MobTypeDefinition {
  readonly mob_type_id: MobTypeId;
  readonly display_name: string;
  /** Whether it hunts players or leaves them be (see {@link MobTemperament}). */
  readonly temperament: MobTemperament;
  /** Health a freshly spawned mob of this type has. */
  readonly max_health: number;
  /**
   * Movement speed (world units per second) while chasing a player — or,
   * for a passive mob, while running from whatever hurt it.
   */
  readonly move_speed: number;
  /** Movement speed (world units per second) while wandering aimlessly. */
  readonly wander_speed: number;
  /**
   * Chance, each time a wandering mob picks a new heading, that it stands
   * still for that stretch instead (an animal stopping to graze). 0 keeps
   * it on the move.
   */
  readonly wander_idle_chance: number;
  /** Damage dealt to a player by one attack (0 for a passive mob). */
  readonly attack_damage: number;
  /** Horizontal distance within which the mob can attack its target. */
  readonly attack_range: number;
  /** Minimum time between attacks. */
  readonly attack_cooldown_seconds: number;
  /**
   * Players within this distance draw a hostile mob's aggression (0 for a
   * passive mob, which never has any).
   */
  readonly aggro_radius: number;
  /** Collision radius for melee swings and projectiles. */
  readonly hit_radius: number;
  /** Height above the mob's ground position of its hitbox centre. */
  readonly hitbox_center_height: number;
  /**
   * Relative chance of this type being picked when the world spawns a mob
   * near a player. `0` for mobs that only ever appear as a structure's
   * garrison (see @/Structures). Weights compete only within the mob's
   * spawn light: the night's roll is among the creatures of the dark.
   */
  readonly spawn_weight: number;
  /** When the ambient spawner may place it (see {@link MobSpawnLight}). */
  readonly spawns_in: MobSpawnLight;
  /**
   * The ground it spawns on: the ambient spawner only rolls it for a spot
   * whose surface is one of these terrain types (the wild turkey forages
   * the autumn forests' fallen leaves, the penguin the ice and snow), and
   * there its weight competes with everything else of its light. The first
   * is the ground the wiki quotes its spawn share on. Omitted, it spawns on
   * any ground.
   */
  readonly spawn_terrain?: readonly TerrainType[];
  /**
   * The most of this type the ambient spawner lets a world hold at once,
   * on top of its temperament's population cap — a rare beast (the bear)
   * is never more than a couple. Omitted, only the temperament's cap
   * applies.
   */
  readonly max_per_world?: number;
  /**
   * The looks this type comes in (see {@link IMobVariantDefinition}); the
   * first is the default, drawn for a mob with no (or an unknown) variant.
   * Omitted for a type that only ever looks one way.
   */
  readonly variants?: readonly IMobVariantDefinition[];
  /**
   * Set for a mob that never moves from where it was put: it does not
   * wander, flee or chase, and no blow or spell knocks it back (the
   * tutorial's training dummy). Omitted for everything that walks.
   */
  readonly stationary?: true;
  /**
   * Set for mobs that fight at range (see {@link IMobRangedAttack}); a mob
   * without it swings in melee at `attack_range`.
   */
  readonly ranged_attack?: IMobRangedAttack;
  /**
   * For mobs wearing the player character rig: the appearance the client
   * draws them with, which their hitbox is derived from here.
   */
  readonly appearance?: PlayerAppearanceDefinition;
  /** For rig-wearing mobs: the item drawn in the mob's hand. */
  readonly held_item_type_id?: ItemTypeId;
  /**
   * For rig-wearing mobs: what the mob wears, through the same equipment
   * system players dress with (see `@/Equipment`) — the evil wizard's hat
   * is a worn `wizard_hat`. Omitted, the mob wears the starter outfit dyed
   * its appearance's default colours (`getMobEquipmentLoadout`).
   */
  readonly equipment?: EquipmentLoadout;
  /**
   * What the mob drops when it is slain (rolled like a block's drop table,
   * see `@/Inventory/item-drops`); omitted for mobs that drop nothing.
   */
  readonly loot?: readonly IItemDropEntry[];
  /**
   * For a woolly animal (the sheep): its fleece — sheared with shears for
   * wool that grows back, and partly shed when it is slain unshorn (see
   * `mob-fleece.ts`). Omitted for every mob with nothing to shear.
   */
  readonly fleece?: IMobFleeceDefinition;
}
