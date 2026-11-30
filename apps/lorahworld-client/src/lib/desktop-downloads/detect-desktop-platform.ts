// detect-desktop-platform.ts
//
// Which desktop the /downloads page is being read on, to put that platform's
// download first. A phone or a tablet has none of the app's platforms: the
// page then offers all three alike (and playing in the browser).

import type { DesktopPlatform } from "@lorahworld/common/DesktopRelease";

export interface PlatformHints {
  userAgent: string;
  /** `navigator.userAgentData.platform`, where the browser has it. */
  platform?: string | undefined;
  /** `navigator.maxTouchPoints`: an iPad asks for desktop pages as a Mac. */
  maxTouchPoints?: number | undefined;
}

export function detectDesktopPlatform({
  userAgent,
  platform,
  maxTouchPoints = 0,
}: PlatformHints): DesktopPlatform | null {
  if (/Android|iPhone|iPad|iPod|Mobile|CrOS|PlayStation|Xbox|Nintendo/i.test(userAgent)) {
    return null;
  }
  const hint: string = `${platform ?? ""} ${userAgent}`;
  if (/Windows|Win64|Win32/i.test(hint)) {
    return "windows";
  }
  if (/macOS|Macintosh|Mac OS X/i.test(hint)) {
    // An iPad asking for the desktop site says Macintosh, but has a touch screen
    return maxTouchPoints > 1 ? null : "macos";
  }
  if (/Linux|X11/i.test(hint)) {
    return "linux";
  }
  return null;
}
