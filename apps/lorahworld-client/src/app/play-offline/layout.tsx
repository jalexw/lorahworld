import type { ReactElement, ReactNode } from "react";

// The page is the game: it takes the play page's viewport (never
// pinch-zoomed, reaching under the notch) — see that layout.
export { viewport } from "@/app/(authenticated)/game/play/layout";

export default function PlayOfflineLayout({
  children,
}: {
  children: ReactNode;
}): ReactElement {
  return <>{children}</>;
}
