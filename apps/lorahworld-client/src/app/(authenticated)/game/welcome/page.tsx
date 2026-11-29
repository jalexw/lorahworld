import "server-only";

import type { ReactElement } from "react";
import type { Metadata } from "next";
import renderAtRequestTime from "@/lib/static-export/renderAtRequestTime";
import FirstJoinWelcomeView from "./FirstJoinWelcomeView";

// Outside the `(dashboard)` route group on purpose: the welcome flow is a
// focused fullscreen page, but still under `/game` so the socket the lobby
// opened stays connected.
export default async function FirstJoinWelcomePage(): Promise<ReactElement> {
  await renderAtRequestTime();
  return <FirstJoinWelcomeView />;
}

export const metadata: Metadata = {
  description:
    "Your first time on this Lorahworld server: name your character, pick a look and jump into the world.",
};
