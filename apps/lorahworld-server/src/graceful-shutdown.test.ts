import { describe, expect, test } from "bun:test";
import createGracefulShutdown, {
  installShutdownSignalHandlers,
  type IGracefulShutdownOpts,
  type TShutdownSignal,
} from "./graceful-shutdown";

const silent = { log: () => {}, warn: () => {}, error: () => {} };

/** A shutdown whose `run` the test settles, with a deadline it fires by hand. */
function setup(overrides: Partial<IGracefulShutdownOpts> = {}) {
  const exits: number[] = [];
  const runs: string[] = [];
  let settle: { resolve: () => void; reject: (e: Error) => void } | null = null;
  let deadline: (() => void) | null = null;
  let deadlineMs: number | null = null;
  let deadlineCleared = false;
  const shutdown = createGracefulShutdown({
    run: (signal: string): Promise<void> => {
      runs.push(signal);
      return new Promise<void>((resolve, reject): void => {
        settle = { resolve, reject };
      });
    },
    timeoutMs: 20_000,
    logger: silent,
    exit: (code: number): void => {
      exits.push(code);
    },
    setTimeout: (fn: () => void, ms: number): unknown => {
      deadline = fn;
      deadlineMs = ms;
      return "deadline";
    },
    clearTimeout: (timer: unknown): void => {
      if (timer === "deadline") {
        deadlineCleared = true;
      }
    },
    ...overrides,
  });
  return {
    shutdown,
    exits,
    runs,
    settle: () => settle!,
    fireDeadline: () => deadline!(),
    deadlineMs: () => deadlineMs,
    deadlineCleared: () => deadlineCleared,
  };
}

describe("createGracefulShutdown", () => {
  test("runs the shutdown once and exits cleanly when it finishes", async () => {
    const { shutdown, exits, runs, settle, deadlineMs, deadlineCleared } = setup();
    expect(shutdown.isShuttingDown).toBe(false);
    const done = shutdown.begin("SIGTERM");
    expect(shutdown.isShuttingDown).toBe(true);
    expect(runs).toEqual(["SIGTERM"]);
    expect(deadlineMs()).toBe(20_000);
    expect(exits).toEqual([]);

    settle().resolve();
    await done;
    expect(exits).toEqual([0]);
    expect(deadlineCleared()).toBe(true);
  });

  test("a second signal exits at once, and the first run's end exits no more", async () => {
    const { shutdown, exits, runs, settle } = setup();
    const done = shutdown.begin("SIGTERM");
    void shutdown.begin("SIGINT");
    expect(runs).toEqual(["SIGTERM"]);
    expect(exits).toEqual([1]);
    settle().resolve();
    await done;
    expect(exits).toEqual([1]);
  });

  test("exits anyway, failing, when the shutdown overruns its deadline", () => {
    const { shutdown, exits, fireDeadline } = setup();
    void shutdown.begin("SIGTERM");
    fireDeadline();
    expect(exits).toEqual([1]);
  });

  test("a shutdown that throws exits failing", async () => {
    const { shutdown, exits, settle } = setup();
    const done = shutdown.begin("SIGINT");
    settle().reject(new Error("database gone"));
    await done;
    expect(exits).toEqual([1]);
  });
});

describe("installShutdownSignalHandlers", () => {
  test("begins the shutdown on SIGTERM and SIGINT", () => {
    const listeners = new Map<TShutdownSignal, () => void>();
    const begun: string[] = [];
    installShutdownSignalHandlers(
      {
        isShuttingDown: false,
        begin: (signal: string): Promise<void> => {
          begun.push(signal);
          return Promise.resolve();
        },
      },
      {
        on: (signal: TShutdownSignal, listener: () => void): void => {
          listeners.set(signal, listener);
        },
      },
    );
    expect([...listeners.keys()].sort()).toEqual(["SIGINT", "SIGTERM"]);
    listeners.get("SIGTERM")!();
    expect(begun).toEqual(["SIGTERM"]);
  });
});
