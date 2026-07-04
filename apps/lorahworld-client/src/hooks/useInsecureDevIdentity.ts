"use client";

import { useMemo } from "react";
import useConnectionSettings from "@/hooks/useConnectionSettings";

export interface InsecureDevIdentity {
  uid: string;
  username: string;
}

/**
 * Returns the manually-set dev identity when insecure dev uid auth is active
 * (development build + a dev uid saved from the connect form), else null.
 *
 * Must be rendered below GameConnectionSettingsProvider. The game server is
 * the real gate: it only accepts self-declared uids when running with
 * DANGEROUSLY_ALLOW_INSECURE_UID_AUTH=true.
 */
export default function useInsecureDevIdentity(): InsecureDevIdentity | null {
  const settings = useConnectionSettings();
  const dev_uid = settings.dev_uid;
  const dev_username = settings.dev_username;
  // Memoized so consumers can safely use the identity in effect dependency
  // arrays without re-triggering on every render.
  return useMemo((): InsecureDevIdentity | null => {
    // Build-time inlined by Next.js, like useDebug: production builds always
    // resolve to null.
    if (process.env.NODE_ENV !== "development") {
      return null;
    }
    if (typeof dev_uid !== "string" || dev_uid.length === 0) {
      return null;
    }
    return {
      uid: dev_uid,
      username: dev_username || "DevPlayer",
    };
  }, [dev_uid, dev_username]);
}
