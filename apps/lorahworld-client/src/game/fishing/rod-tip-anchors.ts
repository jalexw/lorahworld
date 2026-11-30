// rod-tip-anchors.ts
//
// Where each held fishing rod's tip is, for the line drawn from it to its
// float (`world/fishing/FishingLines.tsx`): every rod in a player's hand
// registers the object at its tip, by holder — the rig in the world, or
// the local player's first-person view model — and the line reads the
// tip's world position each frame.

import type { Object3D, Vector3 } from "three";
import type { IHeldItemHolder } from "@/game/items/held-item-holder";

const anchors = new Map<string, Object3D>();

function anchorKey(uid: string, view: IHeldItemHolder["view"]): string {
  return `${view}:${uid}`;
}

/** Register a rod tip held by `holder`; returns the unregistering function. */
export function registerRodTipAnchor(holder: IHeldItemHolder, tip: Object3D): () => void {
  const key = anchorKey(holder.uid, holder.view);
  anchors.set(key, tip);
  return (): void => {
    if (anchors.get(key) === tip) {
      anchors.delete(key);
    }
  };
}

/**
 * Write the world position of a player's rod tip into `out`, from the view
 * asked for (falling back to their rig in the world); false when no rod in
 * their hand is drawn.
 */
export function readRodTipWorldPosition(
  uid: string,
  prefer: IHeldItemHolder["view"],
  out: Vector3,
): boolean {
  const tip =
    anchors.get(anchorKey(uid, prefer)) ?? anchors.get(anchorKey(uid, "world")) ?? null;
  if (!tip || !isDrawn(tip)) {
    return false;
  }
  tip.getWorldPosition(out);
  return true;
}

/** Whether an object and every parent of it is visible. */
function isDrawn(object: Object3D): boolean {
  for (let node: Object3D | null = object; node; node = node.parent) {
    if (!node.visible) {
      return false;
    }
  }
  return true;
}
