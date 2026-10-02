"use client";

import type { ReactElement } from "react";
import { createPortal } from "react-dom";
import type { IInventoryItem } from "@lorahworld/common/Inventory";
import ItemSlotContents from "./ItemSlotContents";

export interface InventoryDragGhostProps {
  /** The item being dragged; nothing is drawn without one. */
  item: IInventoryItem | null;
  /** `useInventoryDrag`'s ghost ref, which keeps the ghost under the pointer. */
  ghostRef: (element: HTMLElement | null) => void;
}

/**
 * The stack being dragged in the inventory menu, following the pointer.
 * Portalled to the body because the dialog's centring transform would make
 * `position: fixed` relative to the dialog, and never hit-tested
 * (`pointer-events: none`) so the slot beneath it is what the drop finds.
 */
export default function InventoryDragGhost({
  item,
  ghostRef,
}: InventoryDragGhostProps): ReactElement | null {
  if (!item) {
    return null;
  }
  return createPortal(
    <div
      ref={ghostRef}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[100] h-12 w-12 rounded-md border-2 border-sky-400 bg-black/60 shadow-lg"
    >
      <ItemSlotContents item={item} />
    </div>,
    document.body,
  );
}
