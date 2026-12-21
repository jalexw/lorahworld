"use client";

import type { ComponentType, ReactElement } from "react";
import { DYE_ITEM_TYPE_IDS, type DyeItemTypeId, type ItemTypeId } from "@lorahworld/common/Inventory";
import TreeStickModel from "./TreeStickModel";
import StoneAxeModel from "./StoneAxeModel";
import StonePickaxeModel from "./StonePickaxeModel";
import FireStaffModel from "./FireStaffModel";
import WaterStaffModel from "./WaterStaffModel";
import WindStaffModel from "./WindStaffModel";
import EarthStaffModel from "./EarthStaffModel";
import HealingStaffModel from "./HealingStaffModel";
import BlockItemModel from "./BlockItemModel";
import BerriesModel from "./BerriesModel";
import MeatModel from "./MeatModel";
import WearableItemModel from "./WearableItemModel";
import BowModel from "./bow/BowModel";
import ArrowItemModel from "./arrow/ArrowItemModel";
import SwordModel from "./SwordModel";
import BattleaxeModel from "./BattleaxeModel";
import HoeModel from "./farming/HoeModel";
import SeedsModel from "./farming/SeedsModel";
import WheatModel from "./farming/WheatModel";
import HoneyModel from "./farming/HoneyModel";
import WandModel from "./WandModel";
import GrimoireModel from "./GrimoireModel";
import TorchModel from "./TorchModel";
import PotionModel from "./PotionModel";
import {
  BerryTartModel,
  BreadModel,
  MushroomStewModel,
  PumpkinPieModel,
} from "./cooking/CookingModels";
import { HoneyCakeModel, RoastMeatModel } from "./cooking/HearthDishModels";
import { FLASK_ITEM_TYPE_IDS, type FlaskItemTypeId } from "./potion-palettes";
import WoolModel from "./wool/WoolModel";
import ShearsModel from "./wool/ShearsModel";
import DyePouchModel from "./wool/DyePouchModel";
import FishingRodModel from "./fishing/FishingRodModel";
import FishModel from "./fishing/FishModel";

/** The glass flask and every potion: one flask, filled with its potion. */
const FLASK_HELD_ITEM_MODELS = Object.fromEntries(
  FLASK_ITEM_TYPE_IDS.map((item_type_id): [FlaskItemTypeId, ComponentType] => [
    item_type_id,
    (): ReactElement => <PotionModel item_type_id={item_type_id} />,
  ]),
) as Record<FlaskItemTypeId, ComponentType>;

/** Every dye: one linen pouch, its powder in the dye's colour. */
const DYE_HELD_ITEM_MODELS = Object.fromEntries(
  DYE_ITEM_TYPE_IDS.map((item_type_id): [DyeItemTypeId, ComponentType] => [
    item_type_id,
    (): ReactElement => <DyePouchModel item_type_id={item_type_id} />,
  ]),
) as Record<DyeItemTypeId, ComponentType>;

/**
 * Each item type registers its own React Three Fiber component here, so the
 * in-hand look of every item is fully customizable per item type.
 *
 * Convention for held-item models: the grip point (where the character's
 * hand wraps around the item) is at the origin, and the item's length runs
 * along the +Y axis. The hand socket in the character rig orients the item,
 * tilting it forward by the item type's angle (see {@link HeldItemGrip}).
 */
const HELD_ITEM_MODELS: Record<ItemTypeId, ComponentType> = {
  tree_stick: TreeStickModel,
  stone_axe: StoneAxeModel,
  stone_pickaxe: StonePickaxeModel,
  fire_staff: FireStaffModel,
  water_staff: WaterStaffModel,
  wind_staff: WindStaffModel,
  earth_staff: EarthStaffModel,
  healing_staff: HealingStaffModel,
  dirt_block: () => <BlockItemModel block_type="DIRT" />,
  sand_block: () => <BlockItemModel block_type="SAND" />,
  stone_block: () => <BlockItemModel block_type="STONE" />,
  wood_block: () => <BlockItemModel block_type="WOOD_LOG" />,
  leaves_block: () => <BlockItemModel block_type="LEAVES" />,
  portal_block: () => <BlockItemModel block_type="PORTAL" />,
  tall_grass: () => <BlockItemModel block_type="TALL_GRASS" />,
  flower: () => <BlockItemModel block_type="FLOWER" />,
  rose: () => <BlockItemModel block_type="ROSE" />,
  tulip: () => <BlockItemModel block_type="TULIP" />,
  sunflower: () => <BlockItemModel block_type="SUNFLOWER" />,
  daisy: () => <BlockItemModel block_type="DAISY" />,
  bluebell: () => <BlockItemModel block_type="BLUEBELL" />,
  poppy: () => <BlockItemModel block_type="POPPY" />,
  lavender: () => <BlockItemModel block_type="LAVENDER" />,
  dandelion: () => <BlockItemModel block_type="DANDELION" />,
  cornflower: () => <BlockItemModel block_type="CORNFLOWER" />,
  orchid: () => <BlockItemModel block_type="ORCHID" />,
  lily: () => <BlockItemModel block_type="LILY" />,
  edelweiss: () => <BlockItemModel block_type="EDELWEISS" />,
  nightshade: () => <BlockItemModel block_type="NIGHTSHADE" />,
  stones: () => <BlockItemModel block_type="STONES" />,
  bush: () => <BlockItemModel block_type="BUSH" />,
  berry_bush: () => <BlockItemModel block_type="BERRY_BUSH" />,
  snow_block: () => <BlockItemModel block_type="SNOW" />,
  ice_block: () => <BlockItemModel block_type="ICE" />,
  gravel_block: () => <BlockItemModel block_type="GRAVEL" />,
  cactus: () => <BlockItemModel block_type="CACTUS" />,
  dead_bush: () => <BlockItemModel block_type="DEAD_BUSH" />,
  pine_log: () => <BlockItemModel block_type="PINE_LOG" />,
  acacia_log: () => <BlockItemModel block_type="ACACIA_LOG" />,
  jungle_log: () => <BlockItemModel block_type="JUNGLE_LOG" />,
  cherry_log: () => <BlockItemModel block_type="CHERRY_LOG" />,
  dead_log: () => <BlockItemModel block_type="DEAD_LOG" />,
  pine_leaves: () => <BlockItemModel block_type="PINE_LEAVES" />,
  acacia_leaves: () => <BlockItemModel block_type="ACACIA_LEAVES" />,
  jungle_leaves: () => <BlockItemModel block_type="JUNGLE_LEAVES" />,
  cherry_leaves: () => <BlockItemModel block_type="CHERRY_LEAVES" />,
  campfire: () => <BlockItemModel block_type="CAMPFIRE" />,
  wizard_totem: () => <BlockItemModel block_type="WIZARD_TOTEM" />,
  birch_log: () => <BlockItemModel block_type="BIRCH_LOG" />,
  birch_leaves: () => <BlockItemModel block_type="BIRCH_LEAVES" />,
  mossy_stone_block: () => <BlockItemModel block_type="MOSSY_STONE" />,
  sandstone_block: () => <BlockItemModel block_type="SANDSTONE" />,
  fern: () => <BlockItemModel block_type="FERN" />,
  mushroom: () => <BlockItemModel block_type="MUSHROOM" />,
  maple_log: () => <BlockItemModel block_type="MAPLE_LOG" />,
  maple_leaves: () => <BlockItemModel block_type="MAPLE_LEAVES" />,
  aspen_log: () => <BlockItemModel block_type="ASPEN_LOG" />,
  aspen_leaves: () => <BlockItemModel block_type="ASPEN_LEAVES" />,
  pumpkin: () => <BlockItemModel block_type="PUMPKIN" />,
  berries: BerriesModel,
  meat: MeatModel,
  // Clothing in the hand: a hat shrunk to hand size, a folded bundle for the rest
  cloth_shirt: () => <WearableItemModel item_type_id="cloth_shirt" />,
  cloth_pants: () => <WearableItemModel item_type_id="cloth_pants" />,
  cloth_shoes: () => <WearableItemModel item_type_id="cloth_shoes" />,
  leather_tunic: () => <WearableItemModel item_type_id="leather_tunic" />,
  straw_hat: () => <WearableItemModel item_type_id="straw_hat" />,
  wizard_hat: () => <WearableItemModel item_type_id="wizard_hat" />,
  cloth_shorts: () => <WearableItemModel item_type_id="cloth_shorts" />,
  leather_trousers: () => <WearableItemModel item_type_id="leather_trousers" />,
  flared_trousers: () => <WearableItemModel item_type_id="flared_trousers" />,
  pleated_skirt: () => <WearableItemModel item_type_id="pleated_skirt" />,
  cloth_skirt: () => <WearableItemModel item_type_id="cloth_skirt" />,
  long_skirt: () => <WearableItemModel item_type_id="long_skirt" />,
  knit_cap: () => <WearableItemModel item_type_id="knit_cap" />,
  cloth_tunic: () => <WearableItemModel item_type_id="cloth_tunic" />,
  wizard_robe: () => <WearableItemModel item_type_id="wizard_robe" />,
  leather_boots: () => <WearableItemModel item_type_id="leather_boots" />,
  iron_helmet: () => <WearableItemModel item_type_id="iron_helmet" />,
  iron_cuirass: () => <WearableItemModel item_type_id="iron_cuirass" />,
  iron_greaves: () => <WearableItemModel item_type_id="iron_greaves" />,
  iron_boots: () => <WearableItemModel item_type_id="iron_boots" />,
  tutu: () => <WearableItemModel item_type_id="tutu" />,
  ruffle_skirt: () => <WearableItemModel item_type_id="ruffle_skirt" />,
  polka_dot_skirt: () => <WearableItemModel item_type_id="polka_dot_skirt" />,
  gingham_skirt: () => <WearableItemModel item_type_id="gingham_skirt" />,
  heart_skirt: () => <WearableItemModel item_type_id="heart_skirt" />,
  sundress: () => <WearableItemModel item_type_id="sundress" />,
  strawberry_sundress: () => <WearableItemModel item_type_id="strawberry_sundress" />,
  gingham_dress: () => <WearableItemModel item_type_id="gingham_dress" />,
  floral_tea_dress: () => <WearableItemModel item_type_id="floral_tea_dress" />,
  party_dress: () => <WearableItemModel item_type_id="party_dress" />,
  ball_gown: () => <WearableItemModel item_type_id="ball_gown" />,
  starlight_gown: () => <WearableItemModel item_type_id="starlight_gown" />,
  puff_sleeve_blouse: () => <WearableItemModel item_type_id="puff_sleeve_blouse" />,
  candy_stripe_top: () => <WearableItemModel item_type_id="candy_stripe_top" />,
  headband: () => <WearableItemModel item_type_id="headband" />,
  hair_bow: () => <WearableItemModel item_type_id="hair_bow" />,
  polka_dot_bow: () => <WearableItemModel item_type_id="polka_dot_bow" />,
  hair_ribbon: () => <WearableItemModel item_type_id="hair_ribbon" />,
  flower_crown: () => <WearableItemModel item_type_id="flower_crown" />,
  tiara: () => <WearableItemModel item_type_id="tiara" />,
  princess_crown: () => <WearableItemModel item_type_id="princess_crown" />,
  // The bows follow the local player's draw (see HeldBowDrawContext)
  hunting_bow: () => <BowModel bow_id="hunting_bow" />,
  longbow: () => <BowModel bow_id="longbow" />,
  arrow: ArrowItemModel,
  iron_sword: SwordModel,
  iron_battleaxe: BattleaxeModel,
  // The farming kit
  hoe: HoeModel,
  wheat_seeds: SeedsModel,
  wheat: WheatModel,
  honey: HoneyModel,
  bee_hive: () => <BlockItemModel block_type="BEE_HIVE" />,
  // Dressed stone and the chest
  stone_bricks: () => <BlockItemModel block_type="STONE_BRICKS" />,
  cobblestone: () => <BlockItemModel block_type="COBBLESTONE" />,
  oak_planks: () => <BlockItemModel block_type="OAK_PLANKS" />,
  oak_fence: () => <BlockItemModel block_type="OAK_FENCE" />,
  stone_stairs: () => <BlockItemModel block_type="STONE_STAIRS" />,
  stone_battlement: () => <BlockItemModel block_type="STONE_BATTLEMENT" />,
  chest: () => <BlockItemModel block_type="CHEST" />,
  // The dungeons' blocks
  dungeon_wall: () => <BlockItemModel block_type="DUNGEON_WALL" />,
  barrow_stone: () => <BlockItemModel block_type="BARROW_WALL" />,
  webbed_rock: () => <BlockItemModel block_type="WEBBED_WALL" />,
  forge_basalt: () => <BlockItemModel block_type="FORGE_WALL" />,
  demonstone: () => <BlockItemModel block_type="CASTLE_WALL" />,
  demonstone_battlement: () => <BlockItemModel block_type="CASTLE_BATTLEMENT" />,
  demonstone_stairs: () => <BlockItemModel block_type="CASTLE_STAIRS" />,
  drawbridge_planks: () => <BlockItemModel block_type="DRAWBRIDGE" />,
  drawbridge_railing: () => <BlockItemModel block_type="DRAWBRIDGE_RAILING" />,
  royal_carpet: () => <BlockItemModel block_type="ROYAL_CARPET" />,
  demon_banner: () => <BlockItemModel block_type="DEMON_BANNER" />,
  demon_throne: () => <BlockItemModel block_type="DEMON_THRONE" />,
  // The wands: one parametric wand in each one's colours and tip
  mage_wand: () => <WandModel wand_id="mage_wand" />,
  frost_wand: () => <WandModel wand_id="frost_wand" />,
  enchanter_wand: () => <WandModel wand_id="enchanter_wand" />,
  ember_wand: () => <WandModel wand_id="ember_wand" />,
  tide_wand: () => <WandModel wand_id="tide_wand" />,
  gale_wand: () => <WandModel wand_id="gale_wand" />,
  stone_wand: () => <WandModel wand_id="stone_wand" />,
  willow_wand: () => <WandModel wand_id="willow_wand" />,
  // The grimoires: one closed book in each one's colours and emblem
  grimoire_hellfire: () => <GrimoireModel grimoire_id="grimoire_hellfire" />,
  grimoire_maelstrom: () => <GrimoireModel grimoire_id="grimoire_maelstrom" />,
  grimoire_waldgose: () => <GrimoireModel grimoire_id="grimoire_waldgose" />,
  grimoire_earthquake: () => <GrimoireModel grimoire_id="grimoire_earthquake" />,
  grimoire_sanctuary: () => <GrimoireModel grimoire_id="grimoire_sanctuary" />,
  grimoire_sorganeil: () => <GrimoireModel grimoire_id="grimoire_sorganeil" />,
  grimoire_catastravia: () => <GrimoireModel grimoire_id="grimoire_catastravia" />,
  grimoire_judradjim: () => <GrimoireModel grimoire_id="grimoire_judradjim" />,
  grimoire_blizzard: () => <GrimoireModel grimoire_id="grimoire_blizzard" />,
  grimoire_wayfarers_blessing: () => <GrimoireModel grimoire_id="grimoire_wayfarers_blessing" />,
  // The birds' nest
  bird_nest: () => <BlockItemModel block_type="BIRD_NEST" />,
  // The torch (its light hangs from the hand holding it, see held-light/)
  torch: TorchModel,
  // The crafting stations, as miniatures of their blocks
  workbench: () => <BlockItemModel block_type="WORKBENCH" />,
  alchemy_table: () => <BlockItemModel block_type="ALCHEMY_TABLE" />,
  // The glass flask and the potions (PotionModel)
  ...FLASK_HELD_ITEM_MODELS,
  // The cottage blocks, as miniatures of their blocks (the lantern's light
  // hangs in its glass, see held-light/)
  cherry_planks: () => <BlockItemModel block_type="CHERRY_PLANKS" />,
  birch_planks: () => <BlockItemModel block_type="BIRCH_PLANKS" />,
  hay_bale: () => <BlockItemModel block_type="HAY_BALE" />,
  bookshelf: () => <BlockItemModel block_type="BOOKSHELF" />,
  woven_rug: () => <BlockItemModel block_type="WOVEN_RUG" />,
  flower_pot: () => <BlockItemModel block_type="FLOWER_POT" />,
  lantern: () => <BlockItemModel block_type="LANTERN" />,
  // The campfire's home cooking
  bread: BreadModel,
  berry_tart: BerryTartModel,
  pumpkin_pie: PumpkinPieModel,
  mushroom_stew: MushroomStewModel,
  roast_meat: RoastMeatModel,
  honey_cake: HoneyCakeModel,
  // The village blocks, as miniatures of their blocks
  pine_planks: () => <BlockItemModel block_type="PINE_PLANKS" />,
  oak_stairs: () => <BlockItemModel block_type="OAK_STAIRS" />,
  thatch: () => <BlockItemModel block_type="THATCH" />,
  thatch_stairs: () => <BlockItemModel block_type="THATCH_STAIRS" />,
  clay_bricks: () => <BlockItemModel block_type="CLAY_BRICKS" />,
  plaster: () => <BlockItemModel block_type="PLASTER" />,
  timber_frame: () => <BlockItemModel block_type="TIMBER_FRAME" />,
  glass_window: () => <BlockItemModel block_type="GLASS_WINDOW" />,
  barrel: () => <BlockItemModel block_type="BARREL" />,
  oak_table: () => <BlockItemModel block_type="OAK_TABLE" />,
  oak_chair: () => <BlockItemModel block_type="OAK_CHAIR" />,
  // The water fountain, as a miniature of its block
  fountain: () => <BlockItemModel block_type="FOUNTAIN" />,
  // The cottagecore decorations and the picket fence, as miniatures of their blocks
  pantry_shelf: () => <BlockItemModel block_type="PANTRY_SHELF" />,
  crockery_dresser: () => <BlockItemModel block_type="CROCKERY_DRESSER" />,
  patchwork_quilt: () => <BlockItemModel block_type="PATCHWORK_QUILT" />,
  picnic_blanket: () => <BlockItemModel block_type="PICNIC_BLANKET" />,
  candles: () => <BlockItemModel block_type="CANDLES" />,
  picnic_basket: () => <BlockItemModel block_type="PICNIC_BASKET" />,
  tea_table: () => <BlockItemModel block_type="TEA_TABLE" />,
  rose_trellis: () => <BlockItemModel block_type="ROSE_TRELLIS" />,
  white_picket_fence: () => <BlockItemModel block_type="WHITE_PICKET_FENCE" />,
  // The castle blocks, as miniatures of their blocks
  mossy_stone_bricks: () => <BlockItemModel block_type="MOSSY_STONE_BRICKS" />,
  cracked_stone_bricks: () => <BlockItemModel block_type="CRACKED_STONE_BRICKS" />,
  chiseled_stone_bricks: () => <BlockItemModel block_type="CHISELED_STONE_BRICKS" />,
  arrow_slit: () => <BlockItemModel block_type="ARROW_SLIT" />,
  iron_portcullis: () => <BlockItemModel block_type="IRON_PORTCULLIS" />,
  heraldic_banner: () => <BlockItemModel block_type="HERALDIC_BANNER" />,
  suit_of_armor: () => <BlockItemModel block_type="SUIT_OF_ARMOR" />,
  weapon_rack: () => <BlockItemModel block_type="WEAPON_RACK" />,
  ivy: () => <BlockItemModel block_type="IVY" />,
  cobweb: () => <BlockItemModel block_type="COBWEB" />,
  // The shepherd's kit: a tuft of wool, the shears and (a miniature of its
  // block) the bed — and the dyes, each a pouch of its powder
  wool: WoolModel,
  shears: ShearsModel,
  bed: () => <BlockItemModel block_type="BED" />,
  // The yard blocks, as miniatures of their blocks
  hedge: () => <BlockItemModel block_type="HEDGE" />,
  crate: () => <BlockItemModel block_type="CRATE" />,
  woodpile: () => <BlockItemModel block_type="WOODPILE" />,
  // The angler's rod, and the catch held by the tail — grilled fish too
  fishing_rod: FishingRodModel,
  perch: () => <FishModel item_type_id="perch" />,
  trout: () => <FishModel item_type_id="trout" />,
  bass: () => <FishModel item_type_id="bass" />,
  salmon: () => <FishModel item_type_id="salmon" />,
  pufferfish: () => <FishModel item_type_id="pufferfish" />,
  moonfish: () => <FishModel item_type_id="moonfish" />,
  golden_carp: () => <FishModel item_type_id="golden_carp" />,
  grilled_fish: () => <FishModel item_type_id="grilled_fish" />,
  ...DYE_HELD_ITEM_MODELS,
};

export interface HeldItemModelProps {
  item_type_id: ItemTypeId;
}

/** Renders the 3D model for whichever item type a character is holding. */
export default function HeldItemModel({
  item_type_id,
}: HeldItemModelProps): ReactElement | null {
  const ItemModel: ComponentType | undefined = HELD_ITEM_MODELS[item_type_id];
  if (!ItemModel) {
    return null;
  }
  return <ItemModel />;
}
