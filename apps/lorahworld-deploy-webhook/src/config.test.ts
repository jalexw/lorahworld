import { describe, expect, test } from "bun:test";
import {
  DEFAULT_BRANCH,
  DEFAULT_DEPLOY_TIMEOUT_MS,
  DEFAULT_HOSTNAME,
  DEFAULT_PORT,
  loadConfigFromEnv,
} from "./config";

const VALID_SECRET = "a".repeat(32);

describe("loadConfigFromEnv", () => {
  test("throws when the secret is missing", () => {
    expect(() => loadConfigFromEnv({})).toThrow(/DEPLOY_WEBHOOK_SECRET/);
  });

  test("throws when the secret is too short", () => {
    expect(() => loadConfigFromEnv({ DEPLOY_WEBHOOK_SECRET: "short" })).toThrow(
      /at least 16 characters/,
    );
  });

  test("applies defaults", () => {
    const config = loadConfigFromEnv({ DEPLOY_WEBHOOK_SECRET: VALID_SECRET });
    expect(config.secret).toBe(VALID_SECRET);
    expect(config.port).toBe(DEFAULT_PORT);
    expect(config.hostname).toBe(DEFAULT_HOSTNAME);
    expect(config.branch).toBe(DEFAULT_BRANCH);
    expect(config.deployTimeoutMs).toBe(DEFAULT_DEPLOY_TIMEOUT_MS);
    expect(config.exitAfterDeploy).toBe(true);
    // Default repo dir resolves to the monorepo root containing this app.
    expect(config.repoDir.endsWith("/apps/lorahworld-deploy-webhook")).toBe(false);
  });

  test("parses overrides", () => {
    const config = loadConfigFromEnv({
      DEPLOY_WEBHOOK_SECRET: VALID_SECRET,
      DEPLOY_WEBHOOK_PORT: "5000",
      DEPLOY_WEBHOOK_HOST: "0.0.0.0",
      DEPLOY_WEBHOOK_REPO_DIR: "/srv/lorahworld",
      DEPLOY_WEBHOOK_BRANCH: "release/v2",
      DEPLOY_WEBHOOK_TIMEOUT_SECONDS: "60",
      DEPLOY_WEBHOOK_EXIT_AFTER_DEPLOY: "false",
    });
    expect(config.port).toBe(5000);
    expect(config.hostname).toBe("0.0.0.0");
    expect(config.repoDir).toBe("/srv/lorahworld");
    expect(config.branch).toBe("release/v2");
    expect(config.deployTimeoutMs).toBe(60_000);
    expect(config.exitAfterDeploy).toBe(false);
  });

  test("rejects invalid ports", () => {
    for (const port of ["abc", "0", "70000", "-1"]) {
      expect(() =>
        loadConfigFromEnv({ DEPLOY_WEBHOOK_SECRET: VALID_SECRET, DEPLOY_WEBHOOK_PORT: port }),
      ).toThrow(/DEPLOY_WEBHOOK_PORT/);
    }
  });

  test("rejects branch names git could mistake for options", () => {
    for (const branch of ["-main", "bad branch", "a;b"]) {
      expect(() =>
        loadConfigFromEnv({ DEPLOY_WEBHOOK_SECRET: VALID_SECRET, DEPLOY_WEBHOOK_BRANCH: branch }),
      ).toThrow(/DEPLOY_WEBHOOK_BRANCH/);
    }
  });

  test("rejects invalid timeouts", () => {
    expect(() =>
      loadConfigFromEnv({
        DEPLOY_WEBHOOK_SECRET: VALID_SECRET,
        DEPLOY_WEBHOOK_TIMEOUT_SECONDS: "0",
      }),
    ).toThrow(/DEPLOY_WEBHOOK_TIMEOUT_SECONDS/);
  });
});
