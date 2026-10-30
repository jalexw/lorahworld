"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { BufferAttribute, BufferGeometry, LineBasicMaterial, LineLoop } from "three";
import type { TerrainBrushToolId } from "@lorahworld/common/MapEditor";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useMapEditorStore from "@/stores/useMapEditorStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import { isAimEngaged } from "@/game/controls/aim-engaged";
import { readPlayerGameMode } from "@/game/hooks/usePlayerGameMode";
import { aimMapEditor, brushCenterOf } from "@/game/map-editor/map-editor-aim";
import terrainOnlySampler from "@/game/world/terrain/terrain-only-sampler";

extend({ LineLoop, LineBasicMaterial });

/** Points round the ring; how far over the ground it floats. */
const RING_SEGMENTS = 64 as const satisfies number;
const RING_LIFT = 0.08 as const satisfies number;

/** The ring's colour by brush: green lifts, red sinks, gold levels, blue smooths. */
const BRUSH_COLORS: Record<TerrainBrushToolId, string> = {
  raise: "#5BE37D",
  lower: "#F0675E",
  flatten: "#FFD24A",
  smooth: "#6FB8FF",
};

function ringGeometry(): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(RING_SEGMENTS * 3), 3));
  return geometry;
}

/**
 * Where the map editor's terrain brush would stroke: a ring of the brush's
 * radius lying on the ground round the point under the crosshair, its
 * colour the brush's (raise, lower, flatten, smooth), re-laid on the
 * terrain every frame so it follows every bump. Hidden unless the local
 * player edits the map with the terrain brush in hand.
 */
export default function TerrainBrushPreview(): ReactElement {
  const uid: string = useActiveUserUid();
  const loopRef = useRef<LineLoop>(null);
  const materialRef = useRef<LineBasicMaterial>(null);
  const geometryRef = useRef<BufferGeometry>(ringGeometry());

  useFrame((): void => {
    const loop = loopRef.current;
    if (!loop) {
      return;
    }
    const editor = useMapEditorStore.getState();
    const center =
      isAimEngaged() &&
      !useGameMenuOpenStore.getState().open &&
      readPlayerGameMode(uid).edits_map &&
      editor.tool === "terrain"
        ? brushCenterOf(aimMapEditor(uid))
        : null;
    loop.visible = center !== null;
    if (!center) {
      return;
    }
    const sample = terrainOnlySampler();
    const middle: number = sample(center[0], center[1]);
    const positions = geometryRef.current.getAttribute("position") as BufferAttribute;
    for (let i = 0; i < RING_SEGMENTS; i++) {
      const angle: number = (i / RING_SEGMENTS) * Math.PI * 2;
      const x: number = center[0] + Math.cos(angle) * editor.radius;
      const z: number = center[1] + Math.sin(angle) * editor.radius;
      const ground: number = sample(x, z);
      positions.setXYZ(i, x, (Number.isFinite(ground) ? ground : middle) + RING_LIFT, z);
    }
    positions.needsUpdate = true;
    geometryRef.current.computeBoundingSphere();
    materialRef.current?.color.set(BRUSH_COLORS[editor.brush]);
  });

  return (
    <lineLoop ref={loopRef} geometry={geometryRef.current} visible={false} frustumCulled={false}>
      <lineBasicMaterial ref={materialRef} color={BRUSH_COLORS.raise} />
    </lineLoop>
  );
}
