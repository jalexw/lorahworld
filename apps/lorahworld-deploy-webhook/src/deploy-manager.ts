/** Outcome of one execution of the deploy script. */
export interface DeployRunResult {
  readonly exitCode: number | null;
  readonly timedOut: boolean;
  readonly logTail: string;
}

/** One deploy attempt as reported by the status endpoint. */
export interface DeployRecord {
  readonly startedAt: string;
  readonly finishedAt: string | null;
  readonly success: boolean | null;
  readonly exitCode: number | null;
  readonly timedOut: boolean;
  readonly logTail: string;
}

export interface DeployManagerStatus {
  readonly state: "idle" | "running";
  readonly queued: boolean;
  readonly current: DeployRecord | null;
  readonly last: DeployRecord | null;
}

export type RequestDeployOutcome = "started" | "queued";

export interface DeployManagerOptions {
  /** Executes one deploy (in production: the update-and-restart.sh script). */
  readonly runDeploy: () => Promise<DeployRunResult>;
  /**
   * Called once the deploy queue drains with the final run having succeeded.
   * Production uses this to exit the sidecar so systemd restarts it on the
   * freshly deployed code.
   */
  readonly onDeploySucceeded?: () => void;
  readonly log?: (message: string) => void;
  readonly now?: () => Date;
}

export interface DeployManager {
  /**
   * Trigger a deploy. If one is already running, at most one follow-up run is
   * queued (a second push during a deploy must still end up deployed).
   */
  requestDeploy(): RequestDeployOutcome;
  getStatus(): DeployManagerStatus;
  /** Resolves when no deploy is running or queued. Used by tests. */
  settled(): Promise<void>;
}

export function createDeployManager(options: DeployManagerOptions): DeployManager {
  const log = options.log ?? (() => {});
  const now = options.now ?? (() => new Date());

  let running = false;
  let queued = false;
  let current: DeployRecord | null = null;
  let last: DeployRecord | null = null;
  let loopDone: Promise<void> = Promise.resolve();

  async function runLoop(): Promise<void> {
    let finalRunSucceeded = false;
    while (true) {
      const startedAt = now().toISOString();
      current = {
        startedAt,
        finishedAt: null,
        success: null,
        exitCode: null,
        timedOut: false,
        logTail: "",
      };
      log(`deploy started at ${startedAt}`);

      let result: DeployRunResult;
      try {
        result = await options.runDeploy();
      } catch (error) {
        result = {
          exitCode: null,
          timedOut: false,
          logTail: `deploy runner threw: ${error instanceof Error ? error.message : String(error)}`,
        };
      }

      finalRunSucceeded = result.exitCode === 0 && !result.timedOut;
      last = {
        ...current,
        finishedAt: now().toISOString(),
        success: finalRunSucceeded,
        exitCode: result.exitCode,
        timedOut: result.timedOut,
        logTail: result.logTail,
      };
      current = null;
      log(
        `deploy finished: ${finalRunSucceeded ? "success" : "FAILED"}` +
          ` (exit code ${result.exitCode ?? "none"}${result.timedOut ? ", timed out" : ""})`,
      );

      if (!queued) break;
      queued = false;
      log("a deploy request arrived mid-run — running again");
    }

    running = false;
    if (finalRunSucceeded) options.onDeploySucceeded?.();
  }

  return {
    requestDeploy(): RequestDeployOutcome {
      if (running) {
        queued = true;
        log("deploy already running — queued a follow-up run");
        return "queued";
      }
      running = true;
      loopDone = runLoop();
      return "started";
    },
    getStatus(): DeployManagerStatus {
      return { state: running ? "running" : "idle", queued, current, last };
    },
    async settled(): Promise<void> {
      // Loop over the promise: a run may queue another before settling.
      while (running) await loopDone;
    },
  };
}
