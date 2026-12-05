// GameStateBuilderActions.ts
//
// The discrete actions players take, resolved while the tick processes their
// inputs: fighting and training, their inventory, building and farming,
// crafting, talking and emoting, fishing, shearing, sleeping and dyeing. Each
// hands its request to its resolver in ../simulation with the step's context.

import type { MeleeAttackRequest } from "@/SocketEvents/MeleeAttackRequest";
import type { CastSpellRequest } from "@/SocketEvents/CastSpellRequest";
import type { StartDrawingBowRequest } from "@/SocketEvents/StartDrawingBowRequest";
import type { ReleaseBowRequest } from "@/SocketEvents/ReleaseBowRequest";
import type { SpendSkillPointRequest } from "@/SocketEvents/SpendSkillPointRequest";
import type { ResetSkillTreeRequest } from "@/SocketEvents/ResetSkillTreeRequest";
import type { SetItemAbilityRequest } from "@/SocketEvents/SetItemAbilityRequest";
import type { SuicideRequest } from "@/SocketEvents/SuicideRequest";
import type { MoveInventoryItemRequest } from "@/SocketEvents/MoveInventoryItemRequest";
import type { DropInventoryItemRequest } from "@/SocketEvents/DropInventoryItemRequest";
import type { EquipItemRequest } from "@/SocketEvents/EquipItemRequest";
import type { UnequipItemRequest } from "@/SocketEvents/UnequipItemRequest";
import type { SelectHeldItemRequest } from "@/SocketEvents/SelectHeldItemRequest";
import type { ConsumeInventoryItemRequest } from "@/SocketEvents/ConsumeInventoryItemRequest";
import type { DyeItemRequest } from "@/SocketEvents/DyeItemRequest";
import type { PlaceBlockRequest } from "@/SocketEvents/PlaceBlockRequest";
import type { StartBreakingBlockRequest } from "@/SocketEvents/StartBreakingBlockRequest";
import type { StopBreakingBlockRequest } from "@/SocketEvents/StopBreakingBlockRequest";
import type { TillSoilRequest } from "@/SocketEvents/TillSoilRequest";
import type { PlantSeedRequest } from "@/SocketEvents/PlantSeedRequest";
import type { HarvestBlockRequest } from "@/SocketEvents/HarvestBlockRequest";
import type { ChestTransferRequest } from "@/SocketEvents/ChestTransferRequest";
import type { CraftItemRequest } from "@/SocketEvents/CraftItemRequest";
import type { TalkToNpcRequest } from "@/SocketEvents/TalkToNpcRequest";
import type { ChooseDialogOptionRequest } from "@/SocketEvents/ChooseDialogOptionRequest";
import type { PlayEmoteRequest } from "@/SocketEvents/PlayEmoteRequest";
import type { CastFishingLineRequest } from "@/SocketEvents/CastFishingLineRequest";
import type { ReelFishingLineRequest } from "@/SocketEvents/ReelFishingLineRequest";
import type { ShearMobRequest } from "@/SocketEvents/ShearMobRequest";
import type { SleepInBedRequest } from "@/SocketEvents/SleepInBedRequest";
import { resolveSelectHeldItem } from "../simulation/apply-held-items";
import {
  resolveCastFishingLine,
  resolveChestTransfer,
  resolveChooseDialogOption,
  resolveConsumeInventoryItem,
  resolveCraftItem,
  resolveDropInventoryItem,
  resolveDyeItem,
  resolveEquipItem,
  resolveHarvestBlock,
  resolveMeleeAttack,
  resolveMoveInventoryItem,
  resolvePlaceBlock,
  resolvePlantSeed,
  resolvePlayEmote,
  resolveReelFishingLine,
  resolveReleaseBow,
  resolveResetSkillTree,
  resolveSetItemAbility,
  resolveShearMob,
  resolveSleepInBed,
  resolveSpellCast,
  resolveSpendSkillPoint,
  resolveStartBreakingBlock,
  resolveStartDrawingBow,
  resolveStopBreakingBlock,
  resolveSuicide,
  resolveTalkToNpc,
  resolveTillSoil,
  resolveUnequipItem,
} from "../simulation";
import GameStateBuilderMovement from "./GameStateBuilderMovement";

export abstract class GameStateBuilderActions extends GameStateBuilderMovement {
  // Fighting and training

  public applyMeleeAttack(attack: MeleeAttackRequest): void {
    resolveMeleeAttack(this.combatSimulationOpts(), attack);
  }

  public applyCastSpell(cast: CastSpellRequest): void {
    resolveSpellCast(this.combatSimulationOpts(), cast);
  }

  public applyStartDrawingBow(request: StartDrawingBowRequest): void {
    resolveStartDrawingBow(this.combatSimulationOpts(), request);
  }

  public applyReleaseBow(request: ReleaseBowRequest): void {
    resolveReleaseBow(this.combatSimulationOpts(), request);
  }

  public applySpendSkillPoint(request: SpendSkillPointRequest): void {
    resolveSpendSkillPoint(this.combatSimulationOpts(), request);
  }

  public applyResetSkillTree(request: ResetSkillTreeRequest): void {
    resolveResetSkillTree(this.combatSimulationOpts(), request);
  }

  /** The inventory menu: bind a learned ability to a weapon, or clear a slot. */
  public applySetItemAbility(request: SetItemAbilityRequest): void {
    resolveSetItemAbility(this.droppedItemSimulationOpts(), request);
  }

  /** The chat's /suicide: the player kills their own character. */
  public applySuicide(request: SuicideRequest): void {
    resolveSuicide(this.combatSimulationOpts(), request);
  }

  // The inventory

  public applyMoveInventoryItem(request: MoveInventoryItemRequest): void {
    resolveMoveInventoryItem(this.droppedItemSimulationOpts(), request);
  }

  public applyDropInventoryItem(request: DropInventoryItemRequest): void {
    resolveDropInventoryItem(this.droppedItemSimulationOpts(), request);
  }

  public applyEquipItem(request: EquipItemRequest): void {
    resolveEquipItem(this.droppedItemSimulationOpts(), request);
  }

  public applyUnequipItem(request: UnequipItemRequest): void {
    resolveUnequipItem(this.droppedItemSimulationOpts(), request);
  }

  public applySelectHeldItem(request: SelectHeldItemRequest): void {
    resolveSelectHeldItem(this.heldItemsOpts(), request);
  }

  /** Eat or drink one item: food starts (or tops up) the player's health regen. */
  public applyConsumeInventoryItem(request: ConsumeInventoryItemRequest): void {
    resolveConsumeInventoryItem(this.droppedItemSimulationOpts(), request);
  }

  /** See simulation/apply-dye-item.ts. */
  public applyDyeItem(request: DyeItemRequest): void {
    resolveDyeItem(this.droppedItemSimulationOpts(), request);
  }

  public applyCraftItem(request: CraftItemRequest): void {
    resolveCraftItem(this.craftingSimulationOpts(), request);
  }

  // Building and farming

  public applyPlaceBlock(request: PlaceBlockRequest): void {
    resolvePlaceBlock(this.blockEditSimulationOpts(), request);
  }

  public applyStartBreakingBlock(request: StartBreakingBlockRequest): void {
    resolveStartBreakingBlock(this.blockEditSimulationOpts(), request);
  }

  public applyStopBreakingBlock(request: StopBreakingBlockRequest): void {
    resolveStopBreakingBlock(this.blockEditSimulationOpts(), request);
  }

  public applyTillSoil(request: TillSoilRequest): void {
    resolveTillSoil(this.blockEditSimulationOpts(), request);
  }

  public applyPlantSeed(request: PlantSeedRequest): void {
    resolvePlantSeed(this.blockEditSimulationOpts(), request);
  }

  public applyHarvestBlock(request: HarvestBlockRequest): void {
    resolveHarvestBlock(this.blockEditSimulationOpts(), request);
  }

  public applyChestTransfer(request: ChestTransferRequest): void {
    resolveChestTransfer(this.blockEditSimulationOpts(), request);
  }

  // People, animals and the water

  public applyTalkToNpc(request: TalkToNpcRequest): void {
    resolveTalkToNpc(this.npcDialogOpts(), request);
  }

  public applyChooseDialogOption(request: ChooseDialogOptionRequest): void {
    resolveChooseDialogOption(this.npcDialogOpts(), request);
  }

  /** See simulation/emotes/apply-play-emote.ts. */
  public applyPlayEmote(request: PlayEmoteRequest): void {
    resolvePlayEmote(
      { state: this.state, tickrate: this.config.tickrate, log: this.logs.to("emote") },
      request,
    );
  }

  /** See simulation/apply-shear-mob.ts. */
  public applyShearMob(request: ShearMobRequest): void {
    resolveShearMob(this.droppedItemSimulationOpts(), request);
  }

  /** See simulation/spawn-points/apply-sleep-in-bed.ts. */
  public applySleepInBed(request: SleepInBedRequest): void {
    resolveSleepInBed({ state: this.state, log: this.logs.to("spawnPoint") }, request);
  }

  /** See simulation/fishing/apply-cast-fishing-line.ts. */
  public applyCastFishingLine(request: CastFishingLineRequest): void {
    resolveCastFishingLine(this.fishingSimulationOpts(), request);
  }

  /** See simulation/fishing/apply-reel-fishing-line.ts. */
  public applyReelFishingLine(request: ReelFishingLineRequest): void {
    resolveReelFishingLine(this.fishingSimulationOpts(), request);
  }
}

export default GameStateBuilderActions;
