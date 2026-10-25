"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
} from "three";
import {
  BLOCK_SIZE,
  blockCellCenter,
  getBlockTypeDefinition,
  isOrientableBlockType,
  type BlockCellPosition,
} from "@lorahworld/common/Blocks";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { readPlayerGameMode } from "@/game/hooks/usePlayerGameMode";
import useInventoryStore from "@/stores/useInventoryStore";
import { isAimEngaged } from "@/game/controls/aim-engaged";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import computeAimedWorldTarget from "./aimed-block-target";
import { BLOCK_TYPE_COLORS } from "./block-colors";
import { getBlockShapeGeometry } from "./block-appearance";
import { computeBlockInstancePlacement } from "./block-instance-placement";
import placementFacingForCameraYaw from "./placement-facing";
import useBlocksStore from "@/stores/useBlocksStore";
import { blockAtCell } from "@/stores/block-chunks";
import { resolveChestRightClick } from "@/game/chests/chest-right-click";

extend({ Mesh, MeshStandardMaterial, BoxGeometry, LineSegments, LineBasicMaterial });

const GHOST_OPACITY = 0.4;
const OUTLINE_COLOR = "#111111";

const UNIT_BOX = new BoxGeometry(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
const UNIT_BOX_EDGES = new EdgesGeometry(UNIT_BOX);

function centerOfCell(cell: BlockCellPosition): [number, number, number] {
  return [
    blockCellCenter(cell[0]),
    blockCellCenter(cell[1]),
    blockCellCenter(cell[2]),
  ];
}

/**
 * Shows what the crosshair's block interactions would do this instant,
 * while a block item is equipped: a dark outline around the aimed-at block
 * (the left-click mining target) and a translucent ghost of the held block
 * in the cell a right click would fill. Re-aimed every frame from the same
 * raycast the click handlers use, so the preview never lies. An orientable
 * block (a stair, a chest) is ghosted as its own shape, turned to the
 * facing a right click would give it (placement-facing.ts) — so you see
 * which way the stair will climb before placing it; every other block as a
 * plain box filling the cell.
 */
export default function BlockPlacementPreview(): ReactElement {
  const uid: string = useActiveUserUid();
  const groupRef = useRef<Group>(null);
  const outlineRef = useRef<LineSegments>(null);
  const ghostRef = useRef<Mesh>(null);
  const ghostMaterialRef = useRef<MeshStandardMaterial>(null);

  useFrame((): void => {
    const group = groupRef.current;
    const outline = outlineRef.current;
    const ghost = ghostRef.current;
    if (!group || !outline || !ghost) {
      return;
    }

    const locked: boolean = isAimEngaged();
    const menuOpen: boolean = useGameMenuOpenStore.getState().open;
    // A spectator places and mines nothing
    if (!locked || menuOpen || !readPlayerGameMode(uid).interacts) {
      group.visible = false;
      return;
    }

    const inventory = useInventoryStore.getState();
    const equipped = inventory.slots[inventory.selectedSlotIndex] ?? null;
    const useAction = equipped
      ? getItemTypeDefinition(equipped.item_type_id).use_action
      : undefined;
    // Block interactions only exist while a block item is held
    if (useAction?.kind !== "place_block") {
      group.visible = false;
      return;
    }

    const target = computeAimedWorldTarget(uid);
    if (!target) {
      group.visible = false;
      return;
    }
    group.visible = true;

    // Outline the aimed-at block (the left-click mining target)
    if (target.kind === "block") {
      outline.visible = true;
      outline.position.set(...centerOfCell(target.cell));
    } else {
      outline.visible = false;
    }

    // Ghost the block a right click would place — unless the right click
    // would open the chest under the crosshair instead
    const { block_chunks } = useBlocksStore.getState();
    const opens_chest: boolean =
      resolveChestRightClick(target, (x, y, z) => blockAtCell(block_chunks, x, y, z)) !== null;
    const place_cell = opens_chest ? null : target.place_cell;
    if (place_cell) {
      ghost.visible = true;
      const block_type = useAction.block_type;
      if (isOrientableBlockType(block_type)) {
        const { yaw } = useCameraOrientationStore.getState();
        const placement = computeBlockInstancePlacement(
          block_type,
          place_cell,
          undefined,
          placementFacingForCameraYaw(block_type, yaw),
        );
        ghost.geometry = getBlockShapeGeometry(getBlockTypeDefinition(block_type).shape);
        ghost.position.set(...placement.position);
        ghost.rotation.set(0, placement.yaw, 0);
      } else {
        ghost.geometry = UNIT_BOX;
        ghost.position.set(...centerOfCell(place_cell));
        ghost.rotation.set(0, 0, 0);
      }
      const material = ghostMaterialRef.current;
      if (material) {
        material.color.set(BLOCK_TYPE_COLORS[useAction.block_type]);
      }
    } else {
      ghost.visible = false;
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      <lineSegments
        ref={outlineRef}
        geometry={UNIT_BOX_EDGES}
        visible={false}
        scale={1.002}
      >
        <lineBasicMaterial color={OUTLINE_COLOR} />
      </lineSegments>
      <mesh ref={ghostRef} geometry={UNIT_BOX} visible={false}>
        <meshStandardMaterial
          ref={ghostMaterialRef}
          transparent
          opacity={GHOST_OPACITY}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
