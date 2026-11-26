"use client";

// The screen a connected player is shown when the game server shuts down
// under them (see lib/ServerShutdown.ts for the phases, and
// app/(authenticated)/game/ServerShutdownGate.tsx for where it is shown):
// first while the server saves its worlds, then while it is away —
// watching its healthcheck, and reconnecting by itself the moment it is
// back.

import { useEffect, type ReactElement } from "react";
import { Button } from "@schemavaults/ui";
import { CheckCircle, Loader2, LogOut, PowerOff, RefreshCw } from "lucide-react";
import TitleScreen from "@/components/title-screen/TitleScreen";
import { GameServerStatusReadout } from "@/components/game-server-connection-form/GameServerStatusIndicator";
import useGameServerStatus from "@/hooks/useGameServerStatus";
import {
  describeServerShutdown,
  shouldReconnectAfterShutdown,
  type ServerShutdownCopy,
  type ServerShutdownState,
} from "@/lib/ServerShutdown";

/** How often the healthcheck is probed while the server is away. */
export const SERVER_RETURN_POLL_INTERVAL_MS = 3_000 as const satisfies number;
/** How long "the server is back" shows before reconnecting by itself. */
export const AUTO_RECONNECT_DELAY_MS = 1_500 as const satisfies number;

type TShutdownScreenState = Exclude<ServerShutdownState, { phase: "connected" }>;

export interface ServerShutdownScreenProps {
  state: TShutdownScreenState;
  /** The server to watch for its return. */
  game_server_url: string;
  /** Connect afresh (the server is back). */
  onReconnect: () => void;
  /** Give up on this server and go back to the connect page. */
  onLeave: () => void;
}

function ShutdownIcon({ state }: { state: TShutdownScreenState }): ReactElement {
  if (state.phase === "saving") {
    return <Loader2 aria-hidden className="h-5 w-5 shrink-0 animate-spin text-primary" />;
  }
  if (state.saved) {
    return <CheckCircle aria-hidden className="h-5 w-5 shrink-0 text-primary" />;
  }
  return <PowerOff aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground" />;
}

interface WaitForServerProps {
  state: TShutdownScreenState;
  game_server_url: string;
  onReconnect: () => void;
  onLeave: () => void;
}

/** While the server is away: its status, and the way back once it returns. */
function WaitForServer({
  state,
  game_server_url,
  onReconnect,
  onLeave,
}: WaitForServerProps): ReactElement {
  const { status, refresh } = useGameServerStatus(
    game_server_url,
    SERVER_RETURN_POLL_INTERVAL_MS,
  );
  const back: boolean = shouldReconnectAfterShutdown(state, status);

  useEffect(() => {
    if (!back) {
      return;
    }
    const timer = setTimeout(onReconnect, AUTO_RECONNECT_DELAY_MS);
    return (): void => clearTimeout(timer);
  }, [back, onReconnect]);

  return (
    <>
      <GameServerStatusReadout status={status} refresh={refresh} />
      <p className="flex items-center gap-2 text-sm" aria-live="polite">
        <Loader2 aria-hidden className="h-4 w-4 shrink-0 animate-spin text-primary" />
        {back ? "The server is back — reconnecting…" : "Waiting for the server to come back…"}
      </p>
      <div className="flex flex-row flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" className="gap-2" onClick={onLeave}>
          <LogOut aria-hidden className="h-4 w-4" />
          Leave server
        </Button>
        <Button type="button" className="gap-2" disabled={!back} onClick={onReconnect}>
          <RefreshCw aria-hidden className="h-4 w-4" />
          Reconnect now
        </Button>
      </div>
    </>
  );
}

export default function ServerShutdownScreen({
  state,
  game_server_url,
  onReconnect,
  onLeave,
}: ServerShutdownScreenProps): ReactElement {
  const copy: ServerShutdownCopy = describeServerShutdown(state);
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" role="alert" aria-live="assertive">
      <TitleScreen
        tagline={state.phase === "saving" ? "Saving the world" : "Waiting for the server"}
        panelClassName="max-w-md p-4 md:p-6"
      >
        <div className="flex flex-col gap-4">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
            <ShutdownIcon state={state} />
            {copy.title}
          </h2>
          <p className="text-sm text-muted-foreground">{copy.description}</p>
          {state.phase === "closed" ? (
            <WaitForServer
              state={state}
              game_server_url={game_server_url}
              onReconnect={onReconnect}
              onLeave={onLeave}
            />
          ) : (
            <div className="flex flex-row justify-end">
              <Button type="button" variant="outline" className="gap-2" onClick={onLeave}>
                <LogOut aria-hidden className="h-4 w-4" />
                Leave server
              </Button>
            </div>
          )}
        </div>
      </TitleScreen>
    </div>
  );
}
