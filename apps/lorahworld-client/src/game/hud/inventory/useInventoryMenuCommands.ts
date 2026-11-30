"use client";

import { useMemo } from "react";
import type { EquipmentSlotId } from "@lorahworld/common/Equipment";
import type { SkillId } from "@lorahworld/common/SkillTrees";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import type { TInventoryDropAction } from "./inventory-drag";
import type { TDyeTarget } from "@lorahworld/common/Dyes";

export interface IInventoryMenuCommands {
  moveItem: (from_slot: number, to_slot: number) => void;
  /** Throws one (`quantity` 1) or the whole stack (undefined) forward. */
  dropItem: (slot: number, quantity: number | undefined) => void;
  equipItem: (inventory_slot: number) => void;
  unequipItem: (equipment_slot: EquipmentSlotId, to_slot?: number) => void;
  setItemAbility: (
    inventory_slot: number,
    ability_slot: number,
    skill_id: SkillId | null,
  ) => void;
  /** Lays the dye in `dye_slot` on a carried or worn garment. */
  dyeItem: (dye_slot: number, target: TDyeTarget) => void;
  /** Sends whatever a drag and drop resolved to (nothing for null). */
  applyDropAction: (action: TInventoryDropAction) => void;
}

/**
 * The requests the inventory menu sends. Nothing is applied locally: the
 * server's `inventoryUpdated` / `playerEquipmentUpdated` snapshots are what
 * the menu re-renders from. Changing what is worn or bound plays the
 * `equip_swap` sound, laying a dye the `dye_cloth` one.
 */
export default function useInventoryMenuCommands(uid: string): IInventoryMenuCommands {
  const connectionRef = useGameServerConnectionRef();
  return useMemo((): IInventoryMenuCommands => {
    const moveItem = (from_slot: number, to_slot: number): void => {
      connectionRef.current?.moveInventoryItem({
        type: "moveInventoryItem",
        uid,
        from_slot,
        to_slot,
        timestamp: Date.now(),
      });
    };
    const equipItem = (inventory_slot: number): void => {
      playSoundEffect("equip_swap");
      connectionRef.current?.equipItem({
        type: "equipItem",
        uid,
        inventory_slot,
        timestamp: Date.now(),
      });
    };
    const unequipItem = (equipment_slot: EquipmentSlotId, to_slot?: number): void => {
      playSoundEffect("equip_swap");
      connectionRef.current?.unequipItem({
        type: "unequipItem",
        uid,
        equipment_slot,
        ...(to_slot !== undefined ? { to_slot } : {}),
        timestamp: Date.now(),
      });
    };
    const dyeItem = (dye_slot: number, target: TDyeTarget): void => {
      playSoundEffect("dye_cloth");
      connectionRef.current?.dyeItem({
        type: "dyeItem",
        uid,
        dye_slot,
        target,
        timestamp: Date.now(),
      });
    };
    return {
      moveItem,
      equipItem,
      unequipItem,
      dyeItem,
      dropItem: (slot, quantity): void => {
        connectionRef.current?.dropInventoryItem({
          type: "dropInventoryItem",
          uid,
          slot,
          ...(quantity !== undefined ? { quantity } : {}),
          yaw: useCameraOrientationStore.getState().yaw,
          timestamp: Date.now(),
        });
      },
      setItemAbility: (inventory_slot, ability_slot, skill_id): void => {
        playSoundEffect("equip_swap");
        connectionRef.current?.setItemAbility({
          type: "setItemAbility",
          uid,
          inventory_slot,
          ability_slot,
          skill_id,
          timestamp: Date.now(),
        });
      },
      applyDropAction: (action): void => {
        if (action?.kind === "move") {
          moveItem(action.from_slot, action.to_slot);
        } else if (action?.kind === "equip") {
          equipItem(action.inventory_slot);
        } else if (action?.kind === "unequip") {
          unequipItem(action.equipment_slot, action.to_slot);
        } else if (action?.kind === "dye") {
          dyeItem(action.dye_slot, action.target);
        }
      },
    };
  }, [connectionRef, uid]);
}
