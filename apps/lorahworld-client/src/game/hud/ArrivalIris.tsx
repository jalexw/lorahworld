"use client";

import { useEffect, useRef, type ReactNode } from "react";
import useWorldArrivalStore, { getWorldArrivalLook } from "@/stores/useWorldArrivalStore";
import { arrivalIrisStyle } from "@/game/world-arrival/arrival-iris";

/**
 * The iris over the view while the player arrives in the world
 * (`world-arrival/arrival-iris.ts`): painted on the animation frame
 * straight onto the element from the arrival's clock, so it never
 * re-renders React, and gone once the arrival is over.
 */
export default function ArrivalIris(): ReactNode {
  const phase = useWorldArrivalStore((store) => store.phase);
  const reducedMotion: boolean = useWorldArrivalStore((store) => store.reduced_motion);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (phase === "settled") {
      return;
    }
    let frame: number = 0;
    let painted: number = -1;
    const paint = (): void => {
      const element = ref.current;
      const iris: number = getWorldArrivalLook().iris;
      if (element && iris !== painted) {
        painted = iris;
        const style = arrivalIrisStyle(iris, reducedMotion);
        element.style.background = style.background;
        element.style.opacity = String(style.opacity);
      }
      frame = requestAnimationFrame(paint);
    };
    paint();
    return (): void => cancelAnimationFrame(frame);
  }, [phase, reducedMotion]);

  if (phase === "settled") {
    return null;
  }
  return <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0" />;
}
