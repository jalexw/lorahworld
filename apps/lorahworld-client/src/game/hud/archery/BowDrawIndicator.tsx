"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  BOW_MIN_DRAW_FRACTION,
  getBowForItemType,
} from "@lorahworld/common/Archery";
import { countItemsOfType } from "@lorahworld/common/Inventory";
import usePointerLockStore from "@/stores/usePointerLockStore";
import useInventoryStore from "@/stores/useInventoryStore";
import useLocalPlayerBowStore from "@/stores/useLocalPlayerBowStore";
import { getLocalBowDrawFraction } from "@/game/archery/bow-draw-state";
import {
  BOW_DRAW_RING_COLORS,
  formatArrowCount,
  getBowDrawRing,
} from "./bow-draw-ring";

const RING_RADIUS = 15;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const RING_SIZE = 2 * RING_RADIUS + 6;

/**
 * Around the crosshair while a bow is equipped: a ring that fills as the
 * bow is drawn (dim until the draw is long enough to loose, gold at full
 * draw — see `bow-draw-ring.ts`), with a tick where loosing starts, and how
 * many arrows are left underneath. The ring is driven from the frame's
 * animation loop straight onto the SVG, so a draw re-renders nothing.
 */
export default function BowDrawIndicator(): ReactNode {
  const locked = usePointerLockStore((state) => state.locked);
  const bow = useInventoryStore((state) => {
    const held = state.slots[state.selectedSlotIndex] ?? null;
    return held ? getBowForItemType(held.item_type_id) : null;
  });
  const arrows: number = useInventoryStore((state) =>
    bow ? countItemsOfType(state.slots, bow.ammo_item_type_id) : 0,
  );
  const arcRef = useRef<SVGCircleElement>(null);

  const visible: boolean = locked && bow !== null;

  useEffect(() => {
    if (!visible) {
      return;
    }
    let frame: number = 0;
    const tick = (): void => {
      const arc = arcRef.current;
      if (arc) {
        const draw = useLocalPlayerBowStore.getState().draw;
        const ring = getBowDrawRing(
          draw ? getLocalBowDrawFraction(draw, performance.now()) : null,
        );
        arc.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - ring.fill));
        arc.style.stroke = BOW_DRAW_RING_COLORS[ring.state];
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible]);

  if (!visible) {
    return null;
  }

  // Where loosing starts, measured clockwise from the top of the ring
  const tickAngle: number = BOW_MIN_DRAW_FRACTION * 2 * Math.PI;
  const center: number = RING_SIZE / 2;

  return (
    <>
      {/* The ring, centred on the crosshair */}
      <svg
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none"
        width={RING_SIZE}
        height={RING_SIZE}
        viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
      >
        <circle
          cx={center}
          cy={center}
          r={RING_RADIUS}
          fill="none"
          stroke={BOW_DRAW_RING_COLORS.idle}
          strokeWidth={2}
        />
        <circle
          ref={arcRef}
          cx={center}
          cy={center}
          r={RING_RADIUS}
          fill="none"
          stroke={BOW_DRAW_RING_COLORS.idle}
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={RING_CIRCUMFERENCE}
          transform={`rotate(-90 ${center} ${center})`}
          style={{ filter: "drop-shadow(0 0 2px rgba(0,0,0,0.8))" }}
        />
        <line
          x1={center + Math.sin(tickAngle) * (RING_RADIUS - 3)}
          y1={center - Math.cos(tickAngle) * (RING_RADIUS - 3)}
          x2={center + Math.sin(tickAngle) * (RING_RADIUS + 3)}
          y2={center - Math.cos(tickAngle) * (RING_RADIUS + 3)}
          stroke="rgba(255,255,255,0.7)"
          strokeWidth={1.5}
        />
      </svg>
      {/* The arrows left, just under it */}
      <p
        aria-live="polite"
        className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 select-none rounded bg-black/40 px-1.5 text-[10px] leading-4 ${
          arrows > 0 ? "text-white/85" : "text-red-300"
        }`}
        style={{ marginTop: RING_SIZE / 2 + 4 }}
      >
        {formatArrowCount(arrows)}
      </p>
    </>
  );
}
