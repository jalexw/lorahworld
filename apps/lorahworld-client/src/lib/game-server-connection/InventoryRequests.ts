// InventoryRequests.ts
//
// What the local player does with what they carry, wear and have learned —
// moving, dropping, using, crafting and dyeing items, dressing, the held
// slot, skill points and weapon abilities — sent without an
// acknowledgement: the world answers with the updated inventory or skills.

import type {
  ConsumeInventoryItemRequest,
  CraftItemRequest,
  DropInventoryItemRequest,
  DyeItemRequest,
  EquipItemRequest,
  MoveInventoryItemRequest,
  ResetSkillTreeRequest,
  SelectHeldItemRequest,
  SetItemAbilityRequest,
  SpendSkillPointRequest,
  UnequipItemRequest,
} from "@lorahworld/common/SocketEvents";
import { WorldActionRequests } from "./WorldActionRequests";

export abstract class InventoryRequests extends WorldActionRequests {
  public moveInventoryItem(request: MoveInventoryItemRequest): void {
    this.io.emit("moveInventoryItem", request);
  }

  public dropInventoryItem(request: DropInventoryItemRequest): void {
    this.io.emit("dropInventoryItem", request);
  }

  public consumeInventoryItem(request: ConsumeInventoryItemRequest): void {
    this.io.emit("consumeInventoryItem", request);
  }

  /** Craft a recipe up to a number of times (the crafting dialog). */
  public craftItem(request: CraftItemRequest): void {
    this.io.emit("craftItem", request);
  }

  /** Lay a dye on a garment we carry or wear. */
  public dyeItem(request: DyeItemRequest): void {
    this.io.emit("dyeItem", request);
  }

  /** Wear the wearable in one of our inventory slots. */
  public equipItem(request: EquipItemRequest): void {
    this.io.emit("equipItem", request);
  }

  /** Take a worn item off into our inventory. */
  public unequipItem(request: UnequipItemRequest): void {
    this.io.emit("unequipItem", request);
  }

  /** Say which hotbar slot we hold (so everyone sees what is in our hand). */
  public selectHeldItem(request: SelectHeldItemRequest): void {
    this.io.emit("selectHeldItem", request);
  }

  /** Put a skill tree point into a skill (the skills dialog). */
  public spendSkillPoint(request: SpendSkillPointRequest): void {
    this.io.emit("spendSkillPoint", request);
  }

  /** Take back every point spent in a skill tree (the skills dialog). */
  public resetSkillTree(request: ResetSkillTreeRequest): void {
    this.io.emit("resetSkillTree", request);
  }

  /**
   * Bind a learned ability to a weapon in the inventory, or clear one of its
   * ability slots (the inventory menu's abilities panel).
   */
  public setItemAbility(request: SetItemAbilityRequest): void {
    this.io.emit("setItemAbility", request);
  }
}

export default InventoryRequests;
