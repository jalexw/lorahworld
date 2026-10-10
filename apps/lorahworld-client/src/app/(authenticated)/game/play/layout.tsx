import type { ReactElement, ReactNode } from "react";
import type { Viewport } from "next";
import { LORAHWORLD_DARK_PALETTE } from "@/lib/theme/lorahworld-theme";

/**
 * The game page's viewport, over the root layout's: on a phone the page is
 * the game, so it is never pinch-zoomed (every touch is a control — see
 * `game/game.tsx`) and it reaches under the notch and the home indicator
 * (`viewport-fit=cover`; the touch controls keep clear of them with the
 * safe-area insets). The wiki and the lobby keep the browser's defaults.
 */
export const viewport: Viewport = {
  themeColor: LORAHWORLD_DARK_PALETTE.background,
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function GamePlayLayout({
  children,
}: {
  children: ReactNode;
}): ReactElement {
  return <>{children}</>;
}
