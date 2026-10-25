"use client";

import type { ReactElement } from "react";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import HeldItemModel from "./HeldItemModel";
import { getHeldItemForwardTiltRadians } from "./HeldItemGrip";
import useHeldItemSwapAnimation from "./useHeldItemSwapAnimation";
import HeldItemLight from "./held-light/HeldItemLight";

export interface SwappableHeldItemProps {
  /** The item the hand should end up holding; null for an empty hand. */
  item_type_id: ItemTypeId | null;
  /** Where the grip sits in the parent group's space (the hand joint). */
  position: [number, number, number];
}

/**
 * The item in a character's (third-person) hand, gripped at `position` with
 * the item type's carry tilt (the arm's carry pose, which would otherwise
 * swing the item with the raised arm, is undone by `Arm` around this
 * component so the tilt is the item's angle at rest) — and animated
 * through the pocket swap
 * whenever `item_type_id` changes: the old item shrinks down into the
 * pocket, then the new one grows out of it (see {@link heldItemSwap}).
 *
 * The animated group stays mounted while the hand is empty so a swap that
 * draws from an empty hand has its pose applied before the item mounts.
 */
export default function SwappableHeldItem({
  item_type_id,
  position,
}: SwappableHeldItemProps): ReactElement {
  const { shownItemTypeId, itemGroupRef } =
    useHeldItemSwapAnimation(item_type_id);

  return (
    <group position={position}>
      <group ref={itemGroupRef}>
        {shownItemTypeId && (
          <group
            rotation={[getHeldItemForwardTiltRadians(shownItemTypeId), 0, 0]}
          >
            <HeldItemModel item_type_id={shownItemTypeId} />
            {/* A torch lights the area round whoever holds it */}
            <HeldItemLight item_type_id={shownItemTypeId} />
          </group>
        )}
      </group>
    </group>
  );
}
