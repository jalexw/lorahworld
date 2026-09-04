"use client";

import type { ReactElement } from "react";
import useDroppedItemsStore from "@/stores/useDroppedItemsStore";
import DroppedItem from "./DroppedItem";

/**
 * Renders every item stack lying in the world. Like the mob and projectile
 * lists, only the *set* of ids is subscribed to (as a joined string), so the
 * per-tick snapshots of a falling drop never re-render the list.
 */
export default function DroppedItemsRenderer(): ReactElement {
  const idsKey: string = useDroppedItemsStore((state) =>
    Object.keys(state.dropped_items).sort().join("\n"),
  );
  const ids: readonly string[] = idsKey.length > 0 ? idsKey.split("\n") : [];

  return (
    <>
      {ids.map((dropped_item_id: string) => (
        <DroppedItem key={dropped_item_id} dropped_item_id={dropped_item_id} />
      ))}
    </>
  );
}
