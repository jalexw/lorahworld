import { describe, expect, test } from "bun:test";
import { createDeployManager, type DeployRunResult } from "./deploy-manager";

const SUCCESS: DeployRunResult = { exitCode: 0, timedOut: false, logTail: "ok" };
const FAILURE: DeployRunResult = { exitCode: 1, timedOut: false, logTail: "boom" };

interface Deferred {
  resolve: (result: DeployRunResult) => void;
  promise: Promise<DeployRunResult>;
}

function deferred(): Deferred {
  let resolve!: (result: DeployRunResult) => void;
  const promise = new Promise<DeployRunResult>((r) => {
    resolve = r;
  });
  return { resolve, promise };
}

describe("createDeployManager", () => {
  test("runs a deploy when idle", async () => {
    let runs = 0;
    const manager = createDeployManager({
      runDeploy: async () => {
        runs += 1;
        return SUCCESS;
      },
    });

    expect(manager.getStatus().state).toBe("idle");
    expect(manager.requestDeploy()).toBe("started");
    await manager.settled();

    expect(runs).toBe(1);
    const status = manager.getStatus();
    expect(status.state).toBe("idle");
    expect(status.last?.success).toBe(true);
    expect(status.last?.exitCode).toBe(0);
    expect(status.last?.logTail).toBe("ok");
  });

  test("queues at most one follow-up while running", async () => {
    const gates: Deferred[] = [];
    const manager = createDeployManager({
      runDeploy: () => {
        const gate = deferred();
        gates.push(gate);
        return gate.promise;
      },
    });

    expect(manager.requestDeploy()).toBe("started");
    expect(manager.requestDeploy()).toBe("queued");
    expect(manager.requestDeploy()).toBe("queued");
    expect(manager.getStatus().state).toBe("running");
    expect(manager.getStatus().queued).toBe(true);

    gates[0]!.resolve(SUCCESS);
    while (gates.length < 2) await new Promise((resolve) => setTimeout(resolve, 1));
    gates[1]!.resolve(SUCCESS);
    await manager.settled();

    // Three requests while one was in flight collapse into exactly two runs.
    expect(gates.length).toBe(2);
    expect(manager.getStatus().state).toBe("idle");
  });

  test("a failed run records failure and does not fire onDeploySucceeded", async () => {
    let succeeded = 0;
    const manager = createDeployManager({
      runDeploy: async () => FAILURE,
      onDeploySucceeded: () => {
        succeeded += 1;
      },
    });

    manager.requestDeploy();
    await manager.settled();

    expect(succeeded).toBe(0);
    expect(manager.getStatus().last?.success).toBe(false);
    expect(manager.getStatus().last?.exitCode).toBe(1);
  });

  test("a timed-out run counts as failure", async () => {
    const manager = createDeployManager({
      runDeploy: async () => ({ exitCode: 0, timedOut: true, logTail: "" }),
    });
    manager.requestDeploy();
    await manager.settled();
    expect(manager.getStatus().last?.success).toBe(false);
  });

  test("a throwing runner is recorded as a failure, not a crash", async () => {
    const manager = createDeployManager({
      runDeploy: async () => {
        throw new Error("spawn failed");
      },
    });
    manager.requestDeploy();
    await manager.settled();
    const last = manager.getStatus().last;
    expect(last?.success).toBe(false);
    expect(last?.logTail).toContain("spawn failed");
  });

  test("onDeploySucceeded fires only after the queue drains", async () => {
    const results = [FAILURE, SUCCESS];
    const events: string[] = [];
    const manager = createDeployManager({
      runDeploy: async () => {
        const result = results.shift()!;
        events.push(`run:${result.exitCode}`);
        return result;
      },
      onDeploySucceeded: () => {
        events.push("succeeded");
      },
    });

    manager.requestDeploy();
    manager.requestDeploy(); // queued behind the failing first run
    await manager.settled();

    // The first run fails, the queued run succeeds, and only then does the
    // success hook fire (once).
    expect(events).toEqual(["run:1", "run:0", "succeeded"]);
  });
});
