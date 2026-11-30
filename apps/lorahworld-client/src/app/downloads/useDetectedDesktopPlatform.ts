"use client";

import { useEffect, useState } from "react";
import type { DesktopPlatform } from "@lorahworld/common/DesktopRelease";
import { detectDesktopPlatform } from "@/lib/desktop-downloads/detect-desktop-platform";

interface NavigatorWithUserAgentData extends Navigator {
  userAgentData?: { platform?: string };
}

/** The reader's desktop platform, once the page is in the browser (null before, and on a phone). */
export default function useDetectedDesktopPlatform(): DesktopPlatform | null {
  const [platform, setPlatform] = useState<DesktopPlatform | null>(null);
  useEffect((): void => {
    const nav = navigator as NavigatorWithUserAgentData;
    setPlatform(
      detectDesktopPlatform({
        userAgent: nav.userAgent,
        platform: nav.userAgentData?.platform,
        maxTouchPoints: nav.maxTouchPoints,
      }),
    );
  }, []);
  return platform;
}
