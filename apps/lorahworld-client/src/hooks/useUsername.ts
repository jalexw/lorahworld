"use client";

import { useMemo } from "react";
import useConnectionSettings from "./useConnectionSettings";

function useUsername(): string {
  const settings = useConnectionSettings();
  return useMemo(() => settings.username, [settings])
}

export default useUsername;
