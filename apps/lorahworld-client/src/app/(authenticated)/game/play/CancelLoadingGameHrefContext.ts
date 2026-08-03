"use client";

import { createContext, useContext } from "react";

export const CancelLoadingGameHrefContext = createContext<string | null>(null);

export default CancelLoadingGameHrefContext;

export function useCancelLoadingGameHref(): string {
  const href: string | null = useContext(CancelLoadingGameHrefContext);
  if (typeof href !== 'string') {
    throw new Error("Expected useCancelLoadingGameHref() to be called within <CancelLoadingGameHrefContext.Provider>!")
  }
  return href;
}
