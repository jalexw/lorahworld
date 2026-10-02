"use client";

import { useCallback } from "react";
import type { EquipmentState } from "@lorahworld/common/Equipment";
import type { IInventoryItem } from "@lorahworld/common/Inventory";
import useInventoryStore from "@/stores/useInventoryStore";
import useEquipmentStore from "@/stores/useEquipmentStore";
import {
  getInventoryDragEndpointItem,
  resolveInventoryDrop,
  type TInventoryDragEndpoint,
} from "./inventory-drag";
import useInventoryDrag, { type IUseInventoryDragResult } from "./useInventoryDrag";
import type { IInventoryMenuCommands } from "./useInventoryMenuCommands";

export interface IUseInventoryMenuDragOptions {
  /** Whether the menu is open (a close abandons a drag in flight). */
  open: boolean;
  uid: string;
  slots: readonly (IInventoryItem | null)[];
  equipment: EquipmentState | undefined;
  commands: IInventoryMenuCommands;
  /** A drag has begun (the menu lets go of any click-picked stack). */
  onDragStart: () => void;
}

export interface IInventoryMenuDrag extends IUseInventoryDragResult {
  /** The item being dragged, if any. */
  dragItem: IInventoryItem | null;
  /** The slot under the pointer, when letting go there would do something. */
  dropTarget: TInventoryDragEndpoint | null;
}

/**
 * The inventory menu's drag and drop: a drop is resolved against the
 * latest inventory and equipment snapshots when it lands and sent to the
 * server; while dragging, the menu shows the dragged item and the slot it
 * would land in.
 */
export default function useInventoryMenuDrag({
  open,
  uid,
  slots,
  equipment,
  commands,
  onDragStart,
}: IUseInventoryMenuDragOptions): IInventoryMenuDrag {
  const onDrop = useCallback(
    (source: TInventoryDragEndpoint, target: TInventoryDragEndpoint): void => {
      commands.applyDropAction(
        resolveInventoryDrop(
          source,
          target,
          useInventoryStore.getState().slots,
          useEquipmentStore.getState().equipment[uid],
        ),
      );
    },
    [commands, uid],
  );
  const dragging = useInventoryDrag({ enabled: open, onDragStart, onDrop });
  const { drag } = dragging;
  const dragItem = drag
    ? getInventoryDragEndpointItem(drag.source, slots, equipment)
    : null;
  const dropTarget =
    drag && resolveInventoryDrop(drag.source, drag.target, slots, equipment)
      ? drag.target
      : null;
  return { ...dragging, dragItem, dropTarget };
}
