import { loadConfigFromEnv } from "./config";
import { createDeployManager } from "./deploy-manager";
import { UPDATE_PATH, createRequestHandler } from "./handle-request";
import { createDeployScriptRunner } from "./run-deploy-script";

const log = (message: string): void => {
  console.log(`[deploy-webhook] ${message}`);
};

// Give the final journald lines (and any in-flight response) a moment to
// flush before systemd restarts us onto the freshly deployed code.
const EXIT_AFTER_DEPLOY_DELAY_MS = 2_000;

const config = loadConfigFromEnv();

const manager = createDeployManager({
  runDeploy: createDeployScriptRunner(config, log),
  log,
  onDeploySucceeded: () => {
    if (!config.exitAfterDeploy) return;
    log("deploy succeeded — exiting so systemd restarts the sidecar on the updated checkout");
    setTimeout(() => process.exit(0), EXIT_AFTER_DEPLOY_DELAY_MS);
  },
});

const handler = createRequestHandler({ secret: config.secret, manager, log });

const server = Bun.serve({
  hostname: config.hostname,
  port: config.port,
  fetch(request) {
    try {
      return handler(request);
    } catch (error) {
      log(`unhandled error: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`);
      return new Response(JSON.stringify({ error: "internal_error" }), {
        status: 500,
        headers: { "content-type": "application/json" },
      });
    }
  },
});

log(`listening on http://${server.hostname}:${server.port}${UPDATE_PATH}`);
log(`deploying branch "${config.branch}" of ${config.repoDir}`);
