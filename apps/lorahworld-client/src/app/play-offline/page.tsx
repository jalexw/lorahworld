import "server-only";
import type { ReactElement } from "react";
import type { Metadata } from "next";
import renderAtRequestTime from "@/lib/static-export/renderAtRequestTime";
import PlayOfflineView from "@/offline/PlayOfflineView";

/**
 * The game played offline: single-player, with the game server running in
 * the page itself (`src/offline/`) — no sign in and no connection. With the
 * service worker installed (`public/sw.js`) the page and everything it needs
 * are served from the device, so it opens with no network at all.
 */
export default async function PlayOfflinePage(): Promise<ReactElement> {
  await renderAtRequestTime();
  return <PlayOfflineView />;
}

export const metadata: Metadata = {
  title: "Lorahworld | Play Offline",
  description:
    "Play Lorahworld single-player, offline, right in the browser — the whole game runs on your device.",
};
