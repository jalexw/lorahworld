import type { ComponentType } from "react";
import { DEER_BODY_SCALE, type MobTypeId } from "@lorahworld/common/Combat";
import type { MobModelProps } from "./MobModelProps";
import SlimeModel from "./SlimeModel";
import ImpModel from "./ImpModel";
import GoblinModel, { GOBLIN_HEALTH_BAR_HEIGHT } from "./GoblinModel";
import EvilWizardModel, { EVIL_WIZARD_HEALTH_BAR_HEIGHT } from "./EvilWizardModel";
import DeerModel from "./DeerModel";
import RabbitModel from "./RabbitModel";
import BearModel, { BEAR_HEALTH_BAR_HEIGHT } from "./BearModel";
import TurkeyModel from "./TurkeyModel";

/** How a mob type is drawn, and how tall the thing drawn is. */
export interface MobModelRegistryEntry {
  readonly Model: ComponentType<MobModelProps>;
  /** Height above the mob's base to float its health bar at. */
  readonly health_bar_height: number;
}

/**
 * The client-side half of the mob registry: the stats of every mob type live
 * in the common package (the server simulates them), and the model shown for
 * each one lives here. Both the in-game mob renderer and the wiki's mob
 * previews read this map, so a mob type is drawn the same way in both.
 */
export const MOB_MODELS: Record<MobTypeId, MobModelRegistryEntry> = {
  slime: { Model: SlimeModel, health_bar_height: 1.15 },
  imp: { Model: ImpModel, health_bar_height: 1.65 },
  goblin: { Model: GoblinModel, health_bar_height: GOBLIN_HEALTH_BAR_HEIGHT },
  evil_wizard: {
    Model: EvilWizardModel,
    health_bar_height: EVIL_WIZARD_HEALTH_BAR_HEIGHT,
  },
  // The animals: clear of the deer's antler tips (at its drawn size), the
  // rabbit's ears, the bear's hump and the turkey's head and tail fan
  deer: { Model: DeerModel, health_bar_height: 2.1 * DEER_BODY_SCALE },
  rabbit: { Model: RabbitModel, health_bar_height: 0.85 },
  bear: { Model: BearModel, health_bar_height: BEAR_HEALTH_BAR_HEIGHT },
  turkey: { Model: TurkeyModel, health_bar_height: 1.1 },
};

export function getMobModel(mob_type_id: MobTypeId): MobModelRegistryEntry {
  return MOB_MODELS[mob_type_id];
}

export default MOB_MODELS;
