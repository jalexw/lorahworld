// graceful-shutdown.ts
//
// What the server does when it is asked to stop (SIGTERM from `docker
// compose down` / `docker stop` — every deploy — or SIGINT from Ctrl+C):
// run the shutdown once (main.ts: tell the players, stop every world so
// each saves the players in it, flush the writes, close the sockets, the
// HTTP server and the database), then exit. Two ways out of a shutdown that
// will not finish: a second signal exits at once, and a deadline
// (`SHUTDOWN_TIMEOUT_SECONDS`) exits anyway — both with a failure code, so
// whatever supervises the process knows the stop was not clean.
//
// In the container the server runs as PID 1, which the kernel gives no
// default signal handling: without these handlers a SIGTERM would be
// ignored until Docker's grace period ran out and it killed the process,
// losing every player's unsaved progress.

import type { ILogger } from "@lorahworld/common/ILogger";

export type TShutdownSignal = "SIGTERM" | "SIGINT";

export const SHUTDOWN_SIGNALS: readonly TShutdownSignal[] = ["SIGTERM", "SIGINT"];

export interface IGracefulShutdownOpts {
  /** The shutdown itself; the process exits once it settles. */
  run: (signal: string) => Promise<void>;
  /** How long `run` may take before the process exits anyway. */
  timeoutMs: number;
  logger: Pick<ILogger, "log" | "warn" | "error">;
  /** Ends the process (process.exit, unless a test says otherwise). */
  exit: (code: number) => void;
  /** Injectable for tests. */
  setTimeout?: (fn: () => void, ms: number) => unknown;
  clearTimeout?: (timer: unknown) => void;
}

export interface IGracefulShutdown {
  /** Whether a shutdown has begun. */
  readonly isShuttingDown: boolean;
  /**
   * Begin shutting down (for `signal`), resolving once the process has been
   * told to exit. Asked again while a shutdown runs, it exits at once.
   */
  begin(signal: string): Promise<void>;
}

export function createGracefulShutdown(opts: IGracefulShutdownOpts): IGracefulShutdown {
  const schedule = opts.setTimeout ?? ((fn: () => void, ms: number): unknown => setTimeout(fn, ms));
  const cancel =
    opts.clearTimeout ??
    ((timer: unknown): void => clearTimeout(timer as ReturnType<typeof setTimeout>));
  let running: Promise<void> | null = null;
  let exited: boolean = false;
  const exitOnce = (code: number): void => {
    if (!exited) {
      exited = true;
      opts.exit(code);
    }
  };

  return {
    get isShuttingDown(): boolean {
      return running !== null;
    },
    begin(signal: string): Promise<void> {
      if (running) {
        opts.logger.warn(
          `Received ${signal} while shutting down; exiting now without waiting for the shutdown to finish.`,
        );
        exitOnce(1);
        return running;
      }
      const seconds: number = Math.round(opts.timeoutMs / 1000);
      opts.logger.log(
        `Received ${signal}; shutting down gracefully (giving it up to ${seconds}s; send it again to exit at once)...`,
      );
      const deadline: unknown = schedule((): void => {
        opts.logger.error(
          `The graceful shutdown did not finish within ${seconds}s; exiting anyway.`,
        );
        exitOnce(1);
      }, opts.timeoutMs);
      running = (async (): Promise<void> => {
        try {
          await opts.run(signal);
          cancel(deadline);
          opts.logger.log("Shutdown complete.");
          exitOnce(0);
        } catch (e: unknown) {
          cancel(deadline);
          const message: string = e instanceof Error ? (e.stack ?? e.message) : String(e);
          opts.logger.error(`The graceful shutdown failed: ${message}`);
          exitOnce(1);
        }
      })();
      return running;
    },
  };
}

/** Where the signals arrive (the process, unless a test says otherwise). */
export interface ISignalSource {
  on(signal: TShutdownSignal, listener: () => void): unknown;
}

/** Begin `shutdown` on each of `signals` (SIGTERM and SIGINT by default). */
export function installShutdownSignalHandlers(
  shutdown: IGracefulShutdown,
  source: ISignalSource = process,
  signals: readonly TShutdownSignal[] = SHUTDOWN_SIGNALS,
): void {
  for (const signal of signals) {
    source.on(signal, (): void => {
      void shutdown.begin(signal);
    });
  }
}

export default createGracefulShutdown;
