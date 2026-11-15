"use client";

import { useCallback, useLayoutEffect, useMemo, useState, type ReactElement } from "react";
import { Button, VisuallyHidden } from "@schemavaults/ui";
import { Home } from "lucide-react";
import GameExitContext, { type GameExit } from "@/contexts/GameExitContext";
import GameLoadingStateProvider from "@/app/(authenticated)/game/game-loading-state-provider";
import GamePlayView from "@/app/(authenticated)/game/play/GamePlayView";
import TitleScreen from "@/components/title-screen/TitleScreen";
import OfflineGamePausedPanel from "./OfflineGamePausedPanel";
import OfflineGameSession from "./OfflineGameSession";
import OfflineGameSetupForm, { type OfflineGameStart } from "./OfflineGameSetupForm";
import { DEFAULT_OFFLINE_GAME_SETTINGS } from "./offline-game-settings";
import useOfflineGameSettingsStore from "./useOfflineGameSettingsStore";

/** A running session: what it was started with, and a key that is new for every one. */
interface OfflineSessionState extends OfflineGameStart {
  key: number;
  uid: string;
}

/**
 * A plain link, not a router navigation: offline there is no server to
 * answer the router, and the service worker serves the page itself.
 */
function HomeLink(): ReactElement {
  return (
    <div className="absolute top-4 right-4">
      <a href="/">
        <Button variant="outline" className="flex items-center justify-center p-2 hover:cursor-pointer">
          <Home className="h-4 w-4 md:h-6 md:w-6" />
          <VisuallyHidden>Back to the title screen</VisuallyHidden>
        </Button>
      </a>
    </div>
  );
}

/**
 * The offline game, all on one page (so nothing ever has to be fetched to
 * move between its screens): the setup form, the running game, and the
 * panel to continue or end a world the player stepped out of. A session —
 * the local game server and its world — lives from "Start a new world"
 * until "End this world" or the page closing.
 */
export default function PlayOfflineView(): ReactElement {
  const savedSettings = useOfflineGameSettingsStore((store) => store.settings);
  const [session, setSession] = useState<OfflineSessionState | null>(null);
  const [playing, setPlaying] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  // The settings live in localStorage, which the server-rendered page has
  // not read. The form is drawn from the first paint all the same, with the
  // defaults — an empty panel would grow when the form arrived and shift
  // the whole title screen — and is started over with the saved choices as
  // the page comes alive (in a layout effect: before the browser paints
  // that first client render).
  const [hydrated, setHydrated] = useState<boolean>(false);
  useLayoutEffect((): void => setHydrated(true), []);

  const start = useCallback((choice: OfflineGameStart): void => {
    const store = useOfflineGameSettingsStore.getState();
    store.saveSettings(choice);
    const uid: string = store.ensureUid();
    setError(null);
    setSession((previous) => ({ ...choice, key: (previous?.key ?? 0) + 1, uid }));
    setPlaying(true);
  }, []);

  const endWorld = useCallback((): void => {
    setPlaying(false);
    setSession(null);
  }, []);

  const onSessionFailed = useCallback((reason: string): void => {
    setError(`The game could not start: ${reason}`);
    setPlaying(false);
    setSession(null);
  }, []);

  const exit: GameExit = useMemo(
    () => ({
      // Out of the world, which keeps running until it is ended
      leaveGame: (): void => setPlaying(false),
      leaveServer: (): void => setPlaying(false),
    }),
    [],
  );

  return (
    <GameLoadingStateProvider>
      <GameExitContext value={exit}>
        {session ? (
          <OfflineGameSession
            key={session.key}
            uid={session.uid}
            characterName={session.name}
            characterAppearance={session.appearance}
            tutorial={session.tutorial}
            onFailed={onSessionFailed}
          >
            {playing ? (
              <GamePlayView />
            ) : (
              <TitleScreen
                tagline="Playing offline"
                panelClassName="max-w-lg p-6"
                overlay={<HomeLink />}
              >
                <OfflineGamePausedPanel
                  onContinue={(): void => setPlaying(true)}
                  onEndWorld={endWorld}
                />
              </TitleScreen>
            )}
          </OfflineGameSession>
        ) : (
          <TitleScreen
            tagline="Playing offline"
            panelClassName="max-w-2xl p-6"
            overlay={<HomeLink />}
          >
            <OfflineGameSetupForm
              // Its fields start from the settings it is given: a new form
              // once the saved ones are known
              key={hydrated ? "saved" : "defaults"}
              initialSettings={hydrated ? savedSettings : DEFAULT_OFFLINE_GAME_SETTINGS}
              error={error}
              onStart={start}
            />
          </TitleScreen>
        )}
      </GameExitContext>
    </GameLoadingStateProvider>
  );
}
