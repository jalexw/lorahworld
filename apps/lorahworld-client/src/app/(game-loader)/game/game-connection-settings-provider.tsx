"use client";

import { useEffect, useMemo, type PropsWithChildren, type ReactElement } from "react";
import { type ReadonlyURLSearchParams, useSearchParams } from "next/navigation";
import { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";
import { parseGameConnectionSettings, type ConnectionSettingsFormData } from "@/lib/ConnectionSettings";
import ConnectionSettingsContext from "@/contexts/ConnectionSettingsContext";



function GameConnectionSettingsProvider({ children }: PropsWithChildren): ReactElement {
  const searchParams = useSearchParams();
  const setLoadingState = useGameLoadingStateDispatch();

  const settings = useMemo((): ConnectionSettingsFormData => {
    return parseGameConnectionSettings(searchParams);
  }, [searchParams])

  useEffect((): void => {
    if (settings) {
      setLoadingState((state) => ({...state, connectionSettings: true }))
    }
  }, [settings, setLoadingState])

  return <ConnectionSettingsContext.Provider value={settings}>
    { children }
  </ConnectionSettingsContext.Provider>
}

export default GameConnectionSettingsProvider;
