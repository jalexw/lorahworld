// service-worker-registration.ts
//
// When and how the page registers the service worker (`public/sw.js`) —
// the decisions, pure; `components/service-worker/ServiceWorkerRegistration.tsx`
// acts on them.

export const SERVICE_WORKER_PATH = "/sw.js" as const;

export interface ServiceWorkerPlanInput {
  /** `process.env.NODE_ENV` of the build. */
  nodeEnv: string | undefined;
  /** The build's id (`NEXT_PUBLIC_LORAHWORLD_BUILD_ID`, set in next.config.ts). */
  buildId: string | undefined;
  /** Whether the browser has service workers at all (they need a secure context). */
  supported: boolean;
}

export type ServiceWorkerPlan =
  /** Register the worker of this build. */
  | { action: "register"; url: string }
  /**
   * Remove any worker registered here: a development server's assets change
   * under the same names, and a worker left by a production build on the
   * same origin would keep answering with what it cached.
   */
  | { action: "unregister" }
  | { action: "none" };

export function planServiceWorker({
  nodeEnv,
  buildId,
  supported,
}: ServiceWorkerPlanInput): ServiceWorkerPlan {
  if (!supported) {
    return { action: "none" };
  }
  if (nodeEnv !== "production") {
    return { action: "unregister" };
  }
  if (!buildId) {
    // Without a build id a new build would not replace the worker's caches
    return { action: "none" };
  }
  // A new build is a new URL: the browser installs its worker afresh
  return {
    action: "register",
    url: `${SERVICE_WORKER_PATH}?build=${encodeURIComponent(buildId)}`,
  };
}
