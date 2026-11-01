import type { ComponentType } from "react";
import {
  BROODMOTHER_BODY_SCALE,
  DEER_BODY_SCALE,
  type MobTypeId,
} from "@lorahworld/common/Combat";
import type { MobModelProps } from "./MobModelProps";
import SlimeModel from "./SlimeModel";
import ImpModel from "./ImpModel";
import GoblinModel, { GOBLIN_HEALTH_BAR_HEIGHT } from "./GoblinModel";
import EvilWizardModel, { EVIL_WIZARD_HEALTH_BAR_HEIGHT } from "./EvilWizardModel";
import DeerModel from "./DeerModel";
import RabbitModel from "./RabbitModel";
import BearModel, { BEAR_HEALTH_BAR_HEIGHT } from "./BearModel";
import TurkeyModel from "./TurkeyModel";
import SheepModel, { SHEEP_HEALTH_BAR_HEIGHT } from "./SheepModel";
import MountainGoatModel, { MOUNTAIN_GOAT_HEALTH_BAR_HEIGHT } from "./MountainGoatModel";
import PenguinModel, { PENGUIN_HEALTH_BAR_HEIGHT } from "./PenguinModel";
import CamelModel, { CAMEL_HEALTH_BAR_HEIGHT } from "./CamelModel";
import SkeletonModel, { SKELETON_HEALTH_BAR_HEIGHT } from "./SkeletonModel";
import {
  BroodmotherModel,
  CaveSpiderModel,
  SPIDER_HEALTH_BAR_HEIGHT,
} from "./SpiderModel";
import WraithModel, { WRAITH_HEALTH_BAR_HEIGHT } from "./WraithModel";
import StoneGolemModel, { STONE_GOLEM_HEALTH_BAR_HEIGHT } from "./StoneGolemModel";
import HellhoundModel, { HELLHOUND_HEALTH_BAR_HEIGHT } from "./HellhoundModel";
import DreadKnightModel, { DREAD_KNIGHT_HEALTH_BAR_HEIGHT } from "./DreadKnightModel";
import DemonKingModel, { DEMON_KING_HEALTH_BAR_HEIGHT } from "./DemonKingModel";
import TrainingDummyModel, { TRAINING_DUMMY_HEALTH_BAR_HEIGHT } from "./TrainingDummyModel";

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
  // Each biome's own animal: clear of the sheep's fleece, the goat's
  // horns, the penguin's head and the camel's head and hump
  sheep: { Model: SheepModel, health_bar_height: SHEEP_HEALTH_BAR_HEIGHT },
  mountain_goat: { Model: MountainGoatModel, health_bar_height: MOUNTAIN_GOAT_HEALTH_BAR_HEIGHT },
  penguin: { Model: PenguinModel, health_bar_height: PENGUIN_HEALTH_BAR_HEIGHT },
  camel: { Model: CamelModel, health_bar_height: CAMEL_HEALTH_BAR_HEIGHT },
  // The creatures of the dark and the dungeons: clear of the skull, the
  // spiders' backs (the broodmother at her size), the wraith's hood and
  // the golem's shoulders
  skeleton: { Model: SkeletonModel, health_bar_height: SKELETON_HEALTH_BAR_HEIGHT },
  cave_spider: { Model: CaveSpiderModel, health_bar_height: SPIDER_HEALTH_BAR_HEIGHT },
  broodmother: {
    Model: BroodmotherModel,
    health_bar_height: SPIDER_HEALTH_BAR_HEIGHT * BROODMOTHER_BODY_SCALE,
  },
  wraith: { Model: WraithModel, health_bar_height: WRAITH_HEALTH_BAR_HEIGHT },
  stone_golem: { Model: StoneGolemModel, health_bar_height: STONE_GOLEM_HEALTH_BAR_HEIGHT },
  // The Demon King's Castle: clear of the hound's flaming mane, the
  // knight's helm horns and the king's crown and horns
  hellhound: { Model: HellhoundModel, health_bar_height: HELLHOUND_HEALTH_BAR_HEIGHT },
  dread_knight: { Model: DreadKnightModel, health_bar_height: DREAD_KNIGHT_HEALTH_BAR_HEIGHT },
  demon_king: { Model: DemonKingModel, health_bar_height: DEMON_KING_HEALTH_BAR_HEIGHT },
  // The tutorial's training dummy: clear of its sack head's straw tuft
  training_dummy: { Model: TrainingDummyModel, health_bar_height: TRAINING_DUMMY_HEALTH_BAR_HEIGHT },
};

export function getMobModel(mob_type_id: MobTypeId): MobModelRegistryEntry {
  return MOB_MODELS[mob_type_id];
}

export default MOB_MODELS;
