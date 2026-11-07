"use client";

// useDevicePixelRatio.ts
//
// The screen's device pixel ratio, kept current as it changes — the window
// dragged to a screen of another density, or the page zoomed — by watching
// a `(resolution: <ratio>dppx)` media query for the ratio it last read.
// 1 where there is no window.

import { useEffect, useState } from "react";

function currentRatio(): number {
  return typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
}

export default function useDevicePixelRatio(): number {
  const [ratio, setRatio] = useState<number>(currentRatio);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      return;
    }
    let media: MediaQueryList | null = null;
    const watch = (): void => {
      media?.removeEventListener("change", watch);
      const now: number = currentRatio();
      setRatio(now);
      media = window.matchMedia(`(resolution: ${now}dppx)`);
      media.addEventListener("change", watch);
    };
    watch();
    return (): void => media?.removeEventListener("change", watch);
  }, []);
  return ratio;
}
