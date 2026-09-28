"use client";

import { useEffect, useMemo, useRef } from "react";
import type { IHeldBowDrawSource } from "@/game/items/bow/HeldBowDrawContext";
import useActivePreviewAnimation from "./useActivePreviewAnimation";
import { usePreviewAnimationPlayback } from "./useReplayPreviewAnimation";
import { getPreviewBowDraw } from "../preview-bow-draw";

/**
 * A held bow's draw for the editor preview (see `preview-bow-draw.ts`),
 * timed from when the selected clip last started playing — a new pick or a
 * replay starts it over.
 */
export default function usePreviewBowDrawSource(): IHeldBowDrawSource {
  const clip_id = useActivePreviewAnimation();
  const playback: number = usePreviewAnimationPlayback();
  const clipRef = useRef<string | null>(clip_id);
  const startedAtRef = useRef<number>(0);

  useEffect(() => {
    clipRef.current = clip_id;
    startedAtRef.current = performance.now();
  }, [clip_id, playback]);

  return useMemo((): IHeldBowDrawSource => {
    const current = () =>
      getPreviewBowDraw(
        clipRef.current,
        (performance.now() - startedAtRef.current) / 1000,
      );
    return {
      getPull: (): number => current().pull,
      isNocked: (): boolean => current().nocked,
      getAimWeight: (): number => current().aim,
    };
  }, []);
}
