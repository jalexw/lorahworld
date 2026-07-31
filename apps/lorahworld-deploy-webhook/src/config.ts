import { resolve } from "node:path";

/**
 * Runtime configuration for the deploy webhook sidecar, loaded from the
 * environment (in production: the repo-root `.env` via the systemd unit's
 * EnvironmentFile).
 */
export interface DeployWebhookConfig {
  /** Shared secret GitHub Actions must present as `Authorization: Bearer <secret>`. */
  readonly secret: string;
  /** Port the sidecar listens on (default 4270). */
  readonly port: number;
  /** Interface the sidecar binds to. Loopback by default — nginx forwards to it. */
  readonly hostname: string;
  /** Repo checkout the deploy script updates and restarts. */
  readonly repoDir: string;
  /** Branch deployed from (default "main"). */
  readonly branch: string;
  /** Hard cap on a single deploy run before it is killed. */
  readonly deployTimeoutMs: number;
  /**
   * When true (the default), the sidecar exits 0 after a successful deploy so
   * systemd (Restart=always) brings it back up running the freshly pulled
   * sidecar code. Disable for manual/foreground runs.
   */
  readonly exitAfterDeploy: boolean;
}

export const MIN_SECRET_LENGTH = 16;
export const DEFAULT_PORT = 4270;
export const DEFAULT_HOSTNAME = "127.0.0.1";
export const DEFAULT_BRANCH = "main";
export const DEFAULT_DEPLOY_TIMEOUT_MS = 30 * 60 * 1000;

// Conservative allowlist so the branch can be passed to git safely.
const BRANCH_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;

export function loadConfigFromEnv(
  env: Record<string, string | undefined> = process.env,
): DeployWebhookConfig {
  const secret = env.DEPLOY_WEBHOOK_SECRET?.trim() ?? "";
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `DEPLOY_WEBHOOK_SECRET must be at least ${MIN_SECRET_LENGTH} characters ` +
        `(generate one with: openssl rand -hex 32)`,
    );
  }

  let port = DEFAULT_PORT;
  if (env.DEPLOY_WEBHOOK_PORT?.trim()) {
    port = Number.parseInt(env.DEPLOY_WEBHOOK_PORT, 10);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error(`DEPLOY_WEBHOOK_PORT must be a port number, got "${env.DEPLOY_WEBHOOK_PORT}"`);
    }
  }

  const branch = env.DEPLOY_WEBHOOK_BRANCH?.trim() || DEFAULT_BRANCH;
  if (!BRANCH_PATTERN.test(branch)) {
    throw new Error(`DEPLOY_WEBHOOK_BRANCH is not a valid branch name: "${branch}"`);
  }

  let deployTimeoutMs = DEFAULT_DEPLOY_TIMEOUT_MS;
  if (env.DEPLOY_WEBHOOK_TIMEOUT_SECONDS?.trim()) {
    const seconds = Number.parseInt(env.DEPLOY_WEBHOOK_TIMEOUT_SECONDS, 10);
    if (!Number.isInteger(seconds) || seconds < 1) {
      throw new Error(
        `DEPLOY_WEBHOOK_TIMEOUT_SECONDS must be a positive integer, got "${env.DEPLOY_WEBHOOK_TIMEOUT_SECONDS}"`,
      );
    }
    deployTimeoutMs = seconds * 1000;
  }

  return {
    secret,
    port,
    hostname: env.DEPLOY_WEBHOOK_HOST?.trim() || DEFAULT_HOSTNAME,
    // Default to the repo root this source file lives in (src -> app -> apps -> root).
    repoDir: resolve(env.DEPLOY_WEBHOOK_REPO_DIR?.trim() || resolve(import.meta.dir, "../../..")),
    branch,
    deployTimeoutMs,
    exitAfterDeploy: env.DEPLOY_WEBHOOK_EXIT_AFTER_DEPLOY?.trim() !== "false",
  };
}
