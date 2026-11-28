"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import { planServiceWorker } from "@/lib/offline-precache/service-worker-registration";
import { isStaticExportBuild } from "@/lib/static-export/static-export-build";

/**
 * Registers the service worker (`public/sw.js`) that keeps the game on the
 * device for offline play — once the page has loaded, so the download of the
 * build's assets never competes with the page the visitor came for. Under a
 * development server it removes any worker instead, and a static export has
 * no worker to register (see `planServiceWorker`).
 */
export default function ServiceWorkerRegistration(): ReactNode {
  useEffect(() => {
    const plan = planServiceWorker({
      nodeEnv: process.env.NODE_ENV,
      buildId: process.env.NEXT_PUBLIC_LORAHWORLD_BUILD_ID,
      supported: "serviceWorker" in navigator,
      shipsWorker: !isStaticExportBuild(),
    });
    if (plan.action === "none") {
      return;
    }
    if (plan.action === "unregister") {
      void navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          Promise.all(registrations.map((registration) => registration.unregister())),
        )
        .catch((): void => {});
      return;
    }
    const register = (): void => {
      navigator.serviceWorker
        // The worker script itself is never taken from the HTTP cache
        .register(plan.url, { updateViaCache: "none" })
        .catch((e: unknown): void => {
          console.warn("[ServiceWorkerRegistration] Offline play is unavailable:", e);
        });
    };
    if (document.readyState === "complete") {
      register();
      return;
    }
    window.addEventListener("load", register, { once: true });
    return (): void => window.removeEventListener("load", register);
  }, []);

  return null;
}
