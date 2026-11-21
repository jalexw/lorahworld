"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { BoxGeometry, Mesh, MeshStandardMaterial } from "three";
import { getWearableDefinition, type EquipmentSlotId } from "@lorahworld/common/Equipment";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import { getHeadWearableModel } from "@/game/equipment/wearable-models";
import FabricMaterial from "@/game/equipment/fabric/FabricMaterial";

extend({ BoxGeometry, Mesh, MeshStandardMaterial });

/** How small a hat is drawn in the hand compared to on the head. */
const HELD_HAT_SCALE = 0.55 as const satisfies number;

/** A folded garment in the hand: a small stack of cloth per slot. */
const FOLDED_SIZE: Record<Exclude<EquipmentSlotId, "head">, [number, number, number]> = {
  torso: [0.42, 0.14, 0.32],
  legs: [0.34, 0.14, 0.3],
  feet: [0.3, 0.12, 0.22],
};

export interface WearableItemModelProps {
  item_type_id: ItemTypeId;
}

/**
 * A piece of clothing carried in the hand (the hotbar's held model): a hat
 * is its own head-space model shrunk to hand size (fitted to a bare head),
 * and anything else is a folded bundle of cloth in the wearable's default
 * colour and print. Grip at the origin like every held item.
 */
export default function WearableItemModel({
  item_type_id,
}: WearableItemModelProps): ReactElement | null {
  const wearable = getWearableDefinition(item_type_id);
  if (!wearable) {
    return null;
  }
  const color: string = wearable.default_color;
  if (wearable.slot === "head") {
    const entry = getHeadWearableModel(item_type_id);
    if (!entry) {
      return null;
    }
    return (
      <group scale={[HELD_HAT_SCALE, HELD_HAT_SCALE, HELD_HAT_SCALE]} position={[0, -0.3, 0]}>
        <entry.Model color={color} pattern={wearable.pattern ?? null} hairStyle="bald" />
      </group>
    );
  }
  const [w, h, d] = FOLDED_SIZE[wearable.slot];
  return (
    <group position={[0, 0.08, 0]}>
      <mesh>
        <boxGeometry args={[w, h, d]} />
        <FabricMaterial color={color} pattern={wearable.pattern} roughness={0.9} />
      </mesh>
      <mesh position={[0, h * 0.9, 0]} rotation={[0, 0.35, 0]}>
        <boxGeometry args={[w * 0.8, h * 0.8, d * 0.85]} />
        <FabricMaterial color={color} pattern={wearable.pattern} roughness={0.9} />
      </mesh>
    </group>
  );
}
