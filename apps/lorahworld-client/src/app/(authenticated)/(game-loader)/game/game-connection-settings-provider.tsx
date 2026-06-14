"use client";

import { useEffect, useMemo, type PropsWithChildren, type ReactElement } from "react";
import { type ReadonlyURLSearchParams, useSearchParams } from "next/navigation";
import { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";
import { parseGameServerUrl, type ConnectionSettingsFormData } from "@/lib/ConnectionSettings";
import ConnectionSettingsContext from "@/contexts/ConnectionSettingsContext";



function GameConnectionSettingsProvider({ children }: PropsWithChildren): ReactElement {
  const searchParams: ReadonlyURLSearchParams = useSearchParams();
  const setLoadingState = useGameLoadingStateDispatch();

  const gameServerUrl = useMemo((): string => {
    return parseGameServerUrl(searchParams);
  }, [searchParams])

  const settings = useMemo(() => {
    return {
      game_server_url: gameServerUrl
    }
  }, [gameServerUrl]);

  useEffect((): void => {
    if (settings) {
      setLoadingState((state) => ({...state, connectionSettings: true }))
    }
  }, [settings, setLoadingState])

  return (
    <ConnectionSettingsContext.Provider value={settings}>
      {children}
    </ConnectionSettingsContext.Provider>
  );
}

export default GameConnectionSettingsProvider;
