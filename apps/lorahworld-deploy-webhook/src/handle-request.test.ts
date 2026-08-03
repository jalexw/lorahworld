import { describe, expect, test } from "bun:test";
import { createDeployManager, type DeployRunResult } from "./deploy-manager";
import { HEALTH_PATH, PUBLIC_HEALTH_PATH, UPDATE_PATH, createRequestHandler } from "./handle-request";

const SECRET = "s".repeat(32);
const BASE = "http://127.0.0.1:4270";

function makeHandler(runDeploy?: () => Promise<DeployRunResult>) {
  const manager = createDeployManager({
    runDeploy: runDeploy ?? (async () => ({ exitCode: 0, timedOut: false, logTail: "" })),
  });
  return { handler: createRequestHandler({ secret: SECRET, manager }), manager };
}

function deployRequest(options: { method?: string; secret?: string } = {}): Request {
  const headers: Record<string, string> = {};
  if (options.secret !== undefined) headers.authorization = `Bearer ${options.secret}`;
  return new Request(`${BASE}${UPDATE_PATH}`, { method: options.method ?? "POST", headers });
}

describe("createRequestHandler", () => {
  test("healthz responds without auth", async () => {
    const { handler } = makeHandler();
    const response = handler(new Request(`${BASE}${HEALTH_PATH}`));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: "ok",
      deploy: { state: "idle", queued: false },
    });
  });

  test("public healthz responds without auth and with CORS headers", async () => {
    const { handler } = makeHandler();
    const response = handler(new Request(`${BASE}${PUBLIC_HEALTH_PATH}`));
    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(await response.json()).toEqual({
      status: "ok",
      deploy: { state: "idle", queued: false },
    });
  });

  test("public healthz preflight is 204 with CORS headers", () => {
    const { handler } = makeHandler();
    const response = handler(new Request(`${BASE}${PUBLIC_HEALTH_PATH}`, { method: "OPTIONS" }));
    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
  });

  test("public healthz reports a running deploy without leaking the log tail", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => {
      release = r;
    });
    const { handler, manager } = makeHandler(async () => {
      await gate;
      return { exitCode: 0, timedOut: false, logTail: "secret build output" };
    });

    handler(deployRequest({ secret: SECRET }));
    const response = handler(new Request(`${BASE}${PUBLIC_HEALTH_PATH}`));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: "ok",
      deploy: { state: "running", queued: false },
    });

    release();
    await manager.settled();
  });

  test("non-GET on healthz is 405", () => {
    const { handler } = makeHandler();
    const response = handler(new Request(`${BASE}${PUBLIC_HEALTH_PATH}`, { method: "POST" }));
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("GET, OPTIONS");
  });

  test("unknown paths are 404", () => {
    const { handler } = makeHandler();
    expect(handler(new Request(`${BASE}/`, { method: "POST" })).status).toBe(404);
    expect(handler(new Request(`${BASE}/deploy`, { method: "POST" })).status).toBe(404);
  });

  test("missing auth is 401", async () => {
    const { handler } = makeHandler();
    const response = handler(deployRequest({ secret: undefined }));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthorized" });
  });

  test("wrong secret is 401 and does not trigger a deploy", async () => {
    let runs = 0;
    const { handler } = makeHandler(async () => {
      runs += 1;
      return { exitCode: 0, timedOut: false, logTail: "" };
    });
    expect(handler(deployRequest({ secret: "wrong-secret-wrong-secret" })).status).toBe(401);
    expect(runs).toBe(0);
  });

  test("authorized POST starts a deploy", async () => {
    const { handler, manager } = makeHandler();
    const response = handler(deployRequest({ secret: SECRET }));
    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ status: "started" });
    await manager.settled();
    expect(manager.getStatus().last?.success).toBe(true);
  });

  test("authorized POST while running reports queued", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => {
      release = r;
    });
    const { handler, manager } = makeHandler(async () => {
      await gate;
      return { exitCode: 0, timedOut: false, logTail: "" };
    });

    expect(handler(deployRequest({ secret: SECRET })).status).toBe(202);
    const second = handler(deployRequest({ secret: SECRET }));
    expect(second.status).toBe(202);
    expect(await second.json()).toEqual({ status: "queued" });

    release();
    await manager.settled();
  });

  test("authorized GET returns deploy status", async () => {
    const { handler, manager } = makeHandler();
    handler(deployRequest({ secret: SECRET }));
    await manager.settled();

    const response = handler(deployRequest({ method: "GET", secret: SECRET }));
    expect(response.status).toBe(200);
    const body = (await response.json()) as { state: string; last: { success: boolean } };
    expect(body.state).toBe("idle");
    expect(body.last.success).toBe(true);
  });

  test("unauthorized GET status is 401", () => {
    const { handler } = makeHandler();
    expect(handler(deployRequest({ method: "GET" })).status).toBe(401);
  });

  test("other methods on the deploy path are 405", () => {
    const { handler } = makeHandler();
    const response = handler(deployRequest({ method: "DELETE", secret: SECRET }));
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("GET, POST");
  });
});
