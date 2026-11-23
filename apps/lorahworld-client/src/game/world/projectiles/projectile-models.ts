import type { ComponentType } from "react";
import type { ProjectileTypeId } from "@lorahworld/common/Combat";
import type { CombatEffectKind } from "@/stores/useCombatEffectsStore";
import FireballProjectile from "./FireballProjectile";
import WaterballProjectile from "./WaterballProjectile";
import WindGustProjectile from "./WindGustProjectile";
import RockBlastProjectile from "./RockBlastProjectile";
import HealingOrbProjectile from "./HealingOrbProjectile";
import ArrowProjectile from "./ArrowProjectile";
import ZoltraakProjectile from "./ZoltraakProjectile";
import IceShardProjectile from "./IceShardProjectile";
import BoonOrbProjectile from "./BoonOrbProjectile";
import SorganeilProjectile from "./SorganeilProjectile";
import LightArrowProjectile from "./LightArrowProjectile";
import LifeDrainProjectile from "./LifeDrainProjectile";
import FallingStarProjectile from "./FallingStarProjectile";

export interface ProjectileModelProps {
  projectile_id: string;
}

/** How a projectile type is drawn in flight, and what it leaves on impact. */
export interface ProjectileModelRegistryEntry {
  readonly Model: ComponentType<ProjectileModelProps>;
  /** The burst played where the projectile hit something. */
  readonly impact_effect: CombatEffectKind;
}

/**
 * The client-side half of the projectile registry: the flight numbers of
 * every projectile type live on the spell or the bow that launches it (the
 * server simulates them), and the model shown for each one — plus the impact
 * effect — lives here. Adding a projectile type is an entry here next to
 * its spell's registry entry.
 */
export const PROJECTILE_MODELS: Record<
  ProjectileTypeId,
  ProjectileModelRegistryEntry
> = {
  fireball: { Model: FireballProjectile, impact_effect: "fireball_impact" },
  waterball: { Model: WaterballProjectile, impact_effect: "waterball_impact" },
  wind_gust: { Model: WindGustProjectile, impact_effect: "wind_gust_impact" },
  rock_blast: { Model: RockBlastProjectile, impact_effect: "rock_blast_impact" },
  healing_orb: {
    Model: HealingOrbProjectile,
    impact_effect: "healing_orb_impact",
  },
  // Loosed from a bow rather than cast: flies an arc, not a line
  arrow: { Model: ArrowProjectile, impact_effect: "arrow_impact" },
  // Arcane magic: Zoltraak's lance, Sorganeil's binding ring and
  // Catastravia's arrows of light
  zoltraak: { Model: ZoltraakProjectile, impact_effect: "zoltraak_impact" },
  sorganeil: { Model: SorganeilProjectile, impact_effect: "sorganeil_impact" },
  light_arrow: {
    Model: LightArrowProjectile,
    impact_effect: "light_arrow_impact",
  },
  // Life magic's Life Drain: a crimson orb that heals its caster on a hit
  life_drain: {
    Model: LifeDrainProjectile,
    impact_effect: "life_drain_impact",
  },
  // Frost magic: the shard (drawn bigger for Ice Lance and Glacial Prison)
  ice_shard: { Model: IceShardProjectile, impact_effect: "ice_shard_impact" },
  // Enchantment: Boon's golden mote, flying through mobs to an ally
  boon_orb: { Model: BoonOrbProjectile, impact_effect: "boon_orb_impact" },
  // Arcane magic's Starfall: stars called down out of the sky
  falling_star: {
    Model: FallingStarProjectile,
    impact_effect: "falling_star_impact",
  },
};

export function getProjectileModel(
  projectile_type_id: ProjectileTypeId,
): ProjectileModelRegistryEntry {
  return PROJECTILE_MODELS[projectile_type_id];
}

export default PROJECTILE_MODELS;
