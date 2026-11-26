"use client";

import type { ReactElement } from "react";
import { Button } from "@schemavaults/ui";
import { RefreshCw } from "lucide-react";
import useGameServerStatus, {
  type GameServerStatusIndicatorState,
} from "@/hooks/useGameServerStatus";

export interface GameServerStatusIndicatorProps {
  game_server_url: string;
}

export interface GameServerStatusReadoutProps {
  status: GameServerStatusIndicatorState;
  /** Re-check at once. */
  refresh: () => void;
}

interface StatusPresentation {
  label: string;
  description: string;
  dotClassName: string;
}

const STATUS_PRESENTATION: Record<
  GameServerStatusIndicatorState,
  StatusPresentation
> = {
  checking: {
    label: "Checking server status...",
    description: "Probing the game server's healthcheck endpoints.",
    dotClassName: "bg-muted-foreground animate-pulse",
  },
  online: {
    label: "Server online",
    description: "The game server is up and accepting connections.",
    dotClassName: "bg-green-500",
  },
  updating: {
    label: "Server updating",
    description:
      "An update is being deployed — the server is restarting and should be back online shortly.",
    dotClassName: "bg-amber-500 animate-pulse",
  },
  app_down: {
    label: "Game server down",
    description:
      "The server machine is reachable, but the game server is not responding and no update is in progress.",
    dotClassName: "bg-red-500",
  },
  unreachable: {
    label: "Server unreachable",
    description:
      "Nothing responded at this URL — the server machine may be down, or the URL may be incorrect.",
    dotClassName: "bg-red-500",
  },
};

/**
 * Live health readout for the game server URL typed into the connection form,
 * distinguishing "online", "mid-deploy", "app down but machine up", and
 * "machine unreachable" (see lib/GameServerStatus.ts for how).
 */
export default function GameServerStatusIndicator({
  game_server_url,
}: GameServerStatusIndicatorProps): ReactElement {
  const { status, refresh } = useGameServerStatus(game_server_url);
  return <GameServerStatusReadout status={status} refresh={refresh} />;
}

/**
 * The readout itself, for a page that polls the status on its own (the
 * server shutdown screen, which acts on it too).
 */
export function GameServerStatusReadout({
  status,
  refresh,
}: GameServerStatusReadoutProps): ReactElement {
  const presentation: StatusPresentation = STATUS_PRESENTATION[status];

  return (
    <div
      className="rounded-md border px-3 py-2 mt-2"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-row flex-nowrap items-center gap-2">
        <span
          aria-hidden
          className={`h-2.5 w-2.5 shrink-0 rounded-full ${presentation.dotClassName}`}
        />
        <span className="text-sm font-medium grow">{presentation.label}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7 shrink-0"
          aria-label="Re-check server status"
          disabled={status === "checking"}
          onClick={(): void => refresh()}
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>
      <p className="text-sm text-muted-foreground mt-1">
        {presentation.description}
      </p>
    </div>
  );
}
