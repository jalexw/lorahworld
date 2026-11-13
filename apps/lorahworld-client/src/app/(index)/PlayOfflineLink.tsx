"use client";

import type { ReactElement } from "react";
import { Button } from "@schemavaults/ui";
import { WifiOff } from "lucide-react";
import useOfflineReady from "@/hooks/useOfflineReady";

/**
 * Offline play needs neither an account nor a game server, so it is offered
 * straight from the index page. A plain link rather than a router
 * navigation: with no connection there is no server to answer the router,
 * and the service worker serves the page itself.
 */
export default function PlayOfflineLink(): ReactElement {
  const offlineReady: boolean = useOfflineReady();

  return (
    <div className="flex flex-col items-center gap-1">
      <a href="/play-offline" className="flex flex-col items-stretch">
        <Button
          variant="outline"
          className="w-full hover:cursor-pointer flex flex-row gap-2 flex-nowrap"
        >
          <WifiOff className="h-4 w-4" /> Play Offline
        </Button>
      </a>
      <p className="text-xs text-muted-foreground">
        {offlineReady
          ? "Single-player on this device — downloaded, plays with no connection."
          : "Single-player on this device — no sign in, no game server."}
      </p>
    </div>
  );
}
