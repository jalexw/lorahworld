"use client";

import { useEffect, useState } from "react";

/**
 * Whether the game has been downloaded for offline play: true once a
 * service worker is active for the page — it only becomes active after its
 * install has cached everything the offline game needs (`public/sw.js`).
 * False while that download runs, and wherever there is no service worker
 * (a development server, a browser without them).
 */
export default function useOfflineReady(): boolean {
  const [ready, setReady] = useState<boolean>(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      return;
    }
    let cancelled: boolean = false;
    // Resolves when a worker is active here; never when none is registered
    void navigator.serviceWorker.ready.then((): void => {
      if (!cancelled) {
        setReady(true);
      }
    });
    return (): void => {
      cancelled = true;
    };
  }, []);

  return ready;
}
