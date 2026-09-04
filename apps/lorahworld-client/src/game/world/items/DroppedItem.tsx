"use client";

import { useEffect, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Group } from "three";
import useDroppedItemsStore, {
  type DroppedItemsStoreItem,
} from "@/stores/useDroppedItemsStore";
import { shouldSnapCharacterToTarget } from "@/game/hooks/characterPlacement";
import { CHARACTER_TRANSFORM_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import HeldItemModel from "@/game/items/HeldItemModel";

extend({ Group });

/** How high the resting item hovers above the ground, and how far it bobs. */
const HOVER_HEIGHT = 0.12;
const BOB_AMPLITUDE = 0.06;
const BOB_SPEED = 2.2;
/** Radians per second the item turns on the spot. */
const SPIN_SPEED = 1.4;

export interface DroppedItemProps {
  dropped_item_id: string;
}

/**
 * One item stack on the ground: the item type's held model (a miniature
 * block, a stick…), hovering and slowly turning Minecraft-style. While the
 * drop is flying its position is dead-reckoned from the latest server
 * snapshot like a mob's; once it rests the snapshot *is* the position. The
 * store feeds the frame loop through a ref subscription so per-tick
 * snapshots never re-render React.
 */
export default function DroppedItem({
  dropped_item_id,
}: DroppedItemProps): ReactElement | null {
  const groupRef = useRef<Group | null>(null);
  const spinRef = useRef<Group | null>(null);
  const placedRef = useRef<boolean>(false);
  const droppedRef = useRef<DroppedItemsStoreItem | null>(null);
  // The phase offset keeps a pile of drops from bobbing in lockstep
  const phaseRef = useRef<number>(Math.random() * Math.PI * 2);

  const item_type_id = useDroppedItemsStore(
    (state) => state.dropped_items[dropped_item_id]?.item.item_type_id,
  );

  useEffect(() => {
    return useDroppedItemsStore.subscribe(
      (state) => state.dropped_items[dropped_item_id],
      (dropped: DroppedItemsStoreItem | undefined) => {
        droppedRef.current = dropped ?? null;
      },
      { fireImmediately: true },
    );
  }, [dropped_item_id]);

  useFrame((frame, delta: number) => {
    const group = groupRef.current;
    const dropped = droppedRef.current;
    if (!group || !dropped) return;

    let target: [number, number, number];
    if (dropped.resting) {
      target = dropped.position;
    } else {
      const elapsedSecs: number = (Date.now() - dropped.server_timestamp) / 1000;
      target = [
        dropped.position[0] + dropped.velocity[0] * elapsedSecs,
        dropped.position[1] + dropped.velocity[1] * elapsedSecs,
        dropped.position[2] + dropped.velocity[2] * elapsedSecs,
      ];
    }

    const current = group.position;
    if (
      shouldSnapCharacterToTarget(
        placedRef.current,
        [current.x, current.y, current.z],
        target,
      )
    ) {
      current.set(target[0], target[1], target[2]);
      placedRef.current = true;
    } else {
      const lerpFactor: number = 1 - Math.pow(0.01, delta);
      current.x += (target[0] - current.x) * lerpFactor;
      current.y += (target[1] - current.y) * lerpFactor;
      current.z += (target[2] - current.z) * lerpFactor;
    }

    const spin = spinRef.current;
    if (spin) {
      const t: number = frame.clock.elapsedTime + phaseRef.current;
      spin.position.y = HOVER_HEIGHT + Math.sin(t * BOB_SPEED) * BOB_AMPLITUDE;
      spin.rotation.y = (t * SPIN_SPEED) % (Math.PI * 2);
    }
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);

  if (!item_type_id) {
    return null;
  }

  return (
    <group ref={groupRef}>
      <group ref={spinRef}>
        <HeldItemModel item_type_id={item_type_id} />
      </group>
    </group>
  );
}
