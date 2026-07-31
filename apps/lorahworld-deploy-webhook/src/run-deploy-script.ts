import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { DeployWebhookConfig } from "./config";
import type { DeployRunResult } from "./deploy-manager";

/** Path of the deploy script inside the repo checkout. */
export function deployScriptPath(repoDir: string): string {
  return resolve(repoDir, "apps/lorahworld-deploy-webhook/scripts/update-and-restart.sh");
}

const LOG_TAIL_MAX_CHARS = 16_000;

// How long to keep draining stdout/stderr after the script exits. Orphaned
// grandchildren (e.g. a killed deploy's docker build) can inherit the pipes
// and hold them open indefinitely, so never wait on stream end alone.
const STREAM_DRAIN_GRACE_MS = 1_000;

/**
 * Builds the production deploy runner: executes scripts/update-and-restart.sh against the
 * configured repo checkout, mirroring its output to `log` (journald) and
 * keeping a bounded tail for the status endpoint.
 *
 * The script is copied to a temp file first — step 2 of the deploy replaces
 * the checkout (including the script itself) mid-run, and bash reads scripts
 * incrementally, so executing the in-repo file directly could corrupt the run.
 */
export function createDeployScriptRunner(
  config: Pick<DeployWebhookConfig, "repoDir" | "branch" | "deployTimeoutMs">,
  log: (message: string) => void,
): () => Promise<DeployRunResult> {
  return async () => {
    let tail = "";
    const append = (chunk: string) => {
      tail = (tail + chunk).slice(-LOG_TAIL_MAX_CHARS);
    };

    const scratchDir = await mkdtemp(join(tmpdir(), "lorahworld-deploy-"));
    try {
      const scriptCopy = join(scratchDir, "update-and-restart.sh");
      await copyFile(deployScriptPath(config.repoDir), scriptCopy);

      const proc = Bun.spawn(["bash", scriptCopy, config.repoDir, config.branch], {
        cwd: config.repoDir,
        stdout: "pipe",
        stderr: "pipe",
      });

      let timedOut = false;
      const timeout = setTimeout(() => {
        timedOut = true;
        append(`\n[deploy-webhook] deploy exceeded ${config.deployTimeoutMs}ms — killing it\n`);
        log(`deploy exceeded ${config.deployTimeoutMs}ms — killing it`);
        proc.kill("SIGKILL");
      }, config.deployTimeoutMs);

      const forward = async (stream: ReadableStream<Uint8Array>) => {
        const decoder = new TextDecoder();
        for await (const chunk of stream) {
          const text = decoder.decode(chunk, { stream: true });
          append(text);
          for (const line of text.split("\n")) {
            if (line.trim().length > 0) log(line);
          }
        }
      };

      const streamsDone = Promise.all([forward(proc.stdout), forward(proc.stderr)]);
      const exitCode = await proc.exited;
      clearTimeout(timeout);
      await Promise.race([
        streamsDone,
        new Promise<void>((resolve) => setTimeout(resolve, STREAM_DRAIN_GRACE_MS)),
      ]);

      return { exitCode, timedOut, logTail: tail };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      append(`\n[deploy-webhook] failed to run deploy script: ${message}\n`);
      log(`failed to run deploy script: ${message}`);
      return { exitCode: null, timedOut: false, logTail: tail };
    } finally {
      await rm(scratchDir, { recursive: true, force: true }).catch(() => {});
    }
  };
}
