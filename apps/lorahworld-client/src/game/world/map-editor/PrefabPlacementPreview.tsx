"use client";

import { useLayoutEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  ConeGeometry,
  EdgesGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
} from "three";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useMapEditorStore from "@/stores/useMapEditorStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import { isAimEngaged } from "@/game/controls/aim-engaged";
import { readPlayerGameMode } from "@/game/hooks/usePlayerGameMode";
import { aimMapEditor, placeCellOf } from "@/game/map-editor/map-editor-aim";
import { prefabGhost, type IPrefabGhost } from "@/game/map-editor/prefab-ghost";

extend({ Group, InstancedMesh, LineSegments, LineBasicMaterial, Mesh, MeshBasicMaterial });

/** How see-through the ghost's blocks are, and how much smaller than their cells. */
const GHOST_OPACITY = 0.32;
const GHOST_CELL_SCALE = 0.96;
const OUTLINE_COLOR = "#FFD24A";

const GHOST_BOX = new BoxGeometry(GHOST_CELL_SCALE, GHOST_CELL_SCALE, GHOST_CELL_SCALE);
const UNIT_EDGES = new EdgesGeometry(new BoxGeometry(1, 1, 1));
const FRONT_ARROW = new ConeGeometry(0.45, 1.1, 4);
const matrix = new Matrix4();

/** Write the ghost's blocks into the instanced mesh: one translucent box per cell, in its block's colour. */
function writeGhostInstances(mesh: InstancedMesh, ghost: IPrefabGhost): void {
  for (let i = 0; i < ghost.count; i++) {
    matrix.makeTranslation(ghost.cells[3 * i]! + 0.5, ghost.cells[3 * i + 1]! + 0.5, ghost.cells[3 * i + 2]! + 0.5);
    mesh.setMatrixAt(i, matrix);
  }
  mesh.instanceColor = new InstancedBufferAttribute(ghost.colors, 3);
  mesh.count = ghost.count;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

/**
 * Where the map editor's prefab tool would set its prefab down: a
 * translucent ghost of every block of it, in their colours, inside the
 * outline of the cells it claims (whatever stands there is cleared), with
 * an arrow on the ground before its front — following the crosshair's
 * place cell, turned and seeded as the panel says. The ghost is built once
 * per prefab, rotation and seed (`prefab-ghost.ts`) and only moved after.
 * Hidden unless the local player edits the map with the prefabs in hand.
 */
export default function PrefabPlacementPreview(): ReactElement {
  const uid: string = useActiveUserUid();
  const prefab_id = useMapEditorStore((state) => state.prefab_id);
  const rotation = useMapEditorStore((state) => state.rotation);
  const seed = useMapEditorStore((state) => state.seed);
  const ghost: IPrefabGhost = useMemo(() => prefabGhost(prefab_id, rotation, seed), [prefab_id, rotation, seed]);
  const groupRef = useRef<Group>(null);
  const meshRef = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    if (meshRef.current) {
      writeGhostInstances(meshRef.current, ghost);
    }
  }, [ghost]);

  useFrame((): void => {
    const group = groupRef.current;
    if (!group) {
      return;
    }
    const anchor =
      isAimEngaged() &&
      !useGameMenuOpenStore.getState().open &&
      readPlayerGameMode(uid).edits_map &&
      useMapEditorStore.getState().tool === "prefabs"
        ? placeCellOf(aimMapEditor(uid))
        : null;
    group.visible = anchor !== null;
    if (anchor) {
      group.position.set(anchor[0], anchor[1], anchor[2]);
    }
  });

  const { min, max } = ghost.bounds;
  const size: [number, number, number] = [max[0] - min[0] + 1, max[1] - min[1] + 1, max[2] - min[2] + 1];
  const center: [number, number, number] = [min[0] + size[0] / 2, min[1] + size[1] / 2, min[2] + size[2] / 2];
  // The arrow lies on the ground just beyond the middle of the front edge
  const [fx, fz] = ghost.front;
  const arrow: [number, number, number] = [
    center[0] + fx * (size[0] / 2 + 1),
    min[1] + 0.1,
    center[2] + fz * (size[2] / 2 + 1),
  ];

  return (
    <group ref={groupRef} visible={false}>
      <instancedMesh
        ref={meshRef}
        args={[GHOST_BOX, undefined, Math.max(1, ghost.count)]}
        key={`${prefab_id}:${rotation}:${seed}:${ghost.count}`}
        frustumCulled={false}
      >
        <meshBasicMaterial transparent opacity={GHOST_OPACITY} depthWrite={false} />
      </instancedMesh>
      <lineSegments geometry={UNIT_EDGES} position={center} scale={size}>
        <lineBasicMaterial color={OUTLINE_COLOR} />
      </lineSegments>
      <mesh
        geometry={FRONT_ARROW}
        position={arrow}
        // Laid flat, pointing away from the prefab along its front
        rotation={[Math.PI / 2, 0, Math.atan2(-fx, fz)]}
      >
        <meshBasicMaterial color={OUTLINE_COLOR} transparent opacity={0.8} depthWrite={false} />
      </mesh>
    </group>
  );
}
