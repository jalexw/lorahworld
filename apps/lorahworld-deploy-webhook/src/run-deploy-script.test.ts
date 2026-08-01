import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createDeployScriptRunner, deployScriptPath } from "./run-deploy-script";

let fakeRepoDir: string;

async function writeDeployScript(body: string): Promise<void> {
  const scriptPath = deployScriptPath(fakeRepoDir);
  await mkdir(dirname(scriptPath), { recursive: true });
  await writeFile(scriptPath, `#!/usr/bin/env bash\n${body}\n`, { mode: 0o755 });
}

beforeEach(async () => {
  fakeRepoDir = await mkdtemp(join(tmpdir(), "lorahworld-webhook-test-"));
});

afterEach(async () => {
  await rm(fakeRepoDir, { recursive: true, force: true });
});

describe("createDeployScriptRunner", () => {
  test("runs the script with repo dir + branch and captures output", async () => {
    await writeDeployScript('echo "deploying $2 in $1"\necho "oops" >&2');
    const run = createDeployScriptRunner(
      { repoDir: fakeRepoDir, branch: "main", deployTimeoutMs: 10_000 },
      () => {},
    );

    const result = await run();
    expect(result.exitCode).toBe(0);
    expect(result.timedOut).toBe(false);
    expect(result.logTail).toContain(`deploying main in ${fakeRepoDir}`);
    expect(result.logTail).toContain("oops");
  });

  test("reports a failing script's exit code", async () => {
    await writeDeployScript("echo before-failure\nexit 3");
    const run = createDeployScriptRunner(
      { repoDir: fakeRepoDir, branch: "main", deployTimeoutMs: 10_000 },
      () => {},
    );

    const result = await run();
    expect(result.exitCode).toBe(3);
    expect(result.logTail).toContain("before-failure");
  });

  test("kills a run that exceeds the timeout", async () => {
    await writeDeployScript("sleep 30");
    const run = createDeployScriptRunner(
      { repoDir: fakeRepoDir, branch: "main", deployTimeoutMs: 250 },
      () => {},
    );

    const result = await run();
    expect(result.timedOut).toBe(true);
    expect(result.logTail).toContain("killing it");
  });

  test("a missing script is reported as a failed run", async () => {
    const run = createDeployScriptRunner(
      { repoDir: fakeRepoDir, branch: "main", deployTimeoutMs: 10_000 },
      () => {},
    );

    const result = await run();
    expect(result.exitCode).toBe(null);
    expect(result.logTail).toContain("failed to run deploy script");
  });
});
