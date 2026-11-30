"use client";

// FishingLines.tsx
//
// Every fishing line out in the world (`useFishingLinesStore`): its float
// flying out from the rod and riding the water — pulled under while a fish
// bites — and the line from the angler's rod tip down to it, sagging
// slack or drawn taut. The float lands with a splash (and, the local
// player's own, a plop). The rod tip is the drawn rod's
// (`fishing/rod-tip-anchors.ts`) — the first-person view model's for the
// local player looking through their own eyes — or, with no rod drawn, a
// spot over the angler's head.

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Line,
  LineBasicMaterial,
  Vector3,
} from "three";
import { FISHING_ROD_TIP_HEIGHT_FRACTION } from "@lorahworld/common/Fishing";
import { getCharacterStandingHeight } from "@lorahworld/common/player";
import useFishingLinesStore, { getFishingLineView } from "@/stores/useFishingLinesStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import usePlayerAppearancesStore from "@/stores/usePlayerAppearancesStore";
import useCameraViewModeStore from "@/stores/useCameraViewModeStore";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";
import { readRodTipWorldPosition } from "@/game/fishing/rod-tip-anchors";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import { requestWaterSplash } from "@/game/world/water/water-splash-requests";
import FishingFloat from "@/game/items/fishing/FishingFloat";
import { FISHING_ROD_COLORS } from "@/game/items/fishing/fishing-rod-dimensions";
import {
  fishingFloatPose,
  fishingLineSag,
  writeFishingLinePoints,
  type FloatPhase,
} from "./float-motion";

extend({ BufferGeometry, Group, Line, LineBasicMaterial });

/** Straight pieces the line is drawn with. */
const LINE_SEGMENTS = 14;

/** The float's stem: where the line ties on, over its waterline. */
const FLOAT_TIE_HEIGHT = 0.1;

const _tip = new Vector3();

function FishingLineView({ uid, localUid }: { uid: string; localUid: string }): ReactElement {
  const physicsEngine = usePhysicsEngine();
  const floatRef = useRef<Group>(null);
  const phaseRef = useRef<FloatPhase | null>(null);
  const floatAt = useMemo((): [number, number, number] => [0, 0, 0], []);
  const { line, positions } = useMemo(() => {
    const positions = new Float32Array((LINE_SEGMENTS + 1) * 3);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    const material = new LineBasicMaterial({
      color: FISHING_ROD_COLORS.line,
      transparent: true,
      opacity: 0.85,
    });
    const line = new Line(geometry, material);
    line.frustumCulled = false;
    return { line, positions };
  }, []);
  // A primitive is not disposed with its component: free the line's buffers
  // once it is reeled in
  useEffect(
    () => (): void => {
      line.geometry.dispose();
      (line.material as LineBasicMaterial).dispose();
    },
    [line],
  );

  useFrame(() => {
    const view = getFishingLineView(uid);
    const float = floatRef.current;
    if (!view || !float) {
      line.visible = false;
      return;
    }
    const phase: FloatPhase = fishingFloatPose(view, performance.now(), floatAt);
    // The float lands: a little splash, and the local player's plop
    if (phaseRef.current === "flying" && phase !== "flying") {
      const [x, level, z] = view.line.float_position;
      requestWaterSplash({ x, z, level, strength: 0.35 });
      if (uid === localUid) {
        playSoundEffect("float_plop");
      }
    }
    phaseRef.current = phase;
    float.position.set(floatAt[0], floatAt[1], floatAt[2]);

    // The line, from the rod's tip to the float's stem
    const firstPerson: boolean =
      uid === localUid && useCameraViewModeStore.getState().mode === "first_person";
    if (!readRodTipWorldPosition(uid, firstPerson ? "first_person" : "world", _tip)) {
      const local: boolean = uid === localUid && physicsEngine.hasPlayer(uid);
      const movement = usePlayerMovementsStore.getState().player_positions[uid];
      const feet = local ? physicsEngine.getRenderPosition(uid) : movement?.position;
      if (!feet) {
        line.visible = false;
        return;
      }
      const appearance = usePlayerAppearancesStore.getState().appearances[uid];
      _tip.set(
        feet[0],
        feet[1] + FISHING_ROD_TIP_HEIGHT_FRACTION * getCharacterStandingHeight(appearance),
        feet[2],
      );
    }
    const to: [number, number, number] = [floatAt[0], floatAt[1] + FLOAT_TIE_HEIGHT, floatAt[2]];
    const sag: number = fishingLineSag(phase, Math.hypot(to[0] - _tip.x, to[2] - _tip.z));
    writeFishingLinePoints([_tip.x, _tip.y, _tip.z], to, sag, LINE_SEGMENTS, positions);
    const attribute = line.geometry.getAttribute("position") as BufferAttribute;
    attribute.needsUpdate = true;
    line.visible = true;
  });

  return (
    <>
      <primitive object={line} />
      <group ref={floatRef}>
        <FishingFloat />
      </group>
    </>
  );
}

/**
 * Renders every fishing line out in the world. Subscribes only to the set
 * of anglers (as a joined string), so a bite or a float landing never
 * re-renders the list — each line follows its own state in the frame loop.
 */
export default function FishingLines(): ReactElement {
  const localUid: string = useActiveUserUid();
  const anglersKey: string = useFishingLinesStore((state) => Object.keys(state.lines).sort().join(","));
  const anglers: string[] = anglersKey === "" ? [] : anglersKey.split(",");
  return (
    <>
      {anglers.map((uid) => (
        <FishingLineView key={uid} uid={uid} localUid={localUid} />
      ))}
    </>
  );
}
