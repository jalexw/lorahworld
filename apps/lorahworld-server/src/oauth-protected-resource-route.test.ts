import { describe, expect, test } from "bun:test";
import {
  createOAuthProtectedResourceRequestHandler,
  isOAuthProtectedResourceMetadataPath,
  OAUTH_PROTECTED_RESOURCE_NAME,
} from "./oauth-protected-resource-route";

const RESOURCE_URL = "https://game.example.com" as const;
const METADATA_URL = `${RESOURCE_URL}/.well-known/oauth-protected-resource` as const;

describe("isOAuthProtectedResourceMetadataPath", () => {
  test.each([
    "/.well-known/oauth-protected-resource",
    "/.well-known/oauth-protected-resource/",
    "/.well-known/oauth-protected-resource/lorahworld.socket",
  ])("matches %p", (pathname) => {
    expect(isOAuthProtectedResourceMetadataPath(pathname)).toBe(true);
  });

  test.each([
    "/",
    "/lorahworld.healthz",
    "/.well-known/oauth-authorization-server",
    "/.well-known/oauth-protected-resources",
  ])("does not match %p", (pathname) => {
    expect(isOAuthProtectedResourceMetadataPath(pathname)).toBe(false);
  });
});

describe("createOAuthProtectedResourceRequestHandler", () => {
  test("answers the metadata document for the configured resource URL", async () => {
    const handle = createOAuthProtectedResourceRequestHandler({
      resource_url: RESOURCE_URL,
      environment: "test",
    });
    const res = await handle(new Request(METADATA_URL));
    expect(res.status).toBe(200);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.resource).toBe(RESOURCE_URL);
    expect(body.resource_name).toBe(OAUTH_PROTECTED_RESOURCE_NAME);
    expect(body.bearer_methods_supported).toEqual(["header"]);
    expect(Array.isArray(body.authorization_servers)).toBe(true);
    expect((body.authorization_servers as unknown[]).length).toBe(1);
  });

  test("answers CORS preflights without a body", async () => {
    const handle = createOAuthProtectedResourceRequestHandler({
      resource_url: RESOURCE_URL,
      environment: "test",
    });
    const res = await handle(new Request(METADATA_URL, { method: "OPTIONS" }));
    expect(res.status).toBe(204);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(res.headers.get("Access-Control-Allow-Methods")).toContain("GET");
  });

  test("publishes nothing while no resource URL is configured", async () => {
    const saved = process.env.SCHEMAVAULTS_RESOURCE_URL;
    delete process.env.SCHEMAVAULTS_RESOURCE_URL;
    try {
      const handle = createOAuthProtectedResourceRequestHandler({
        resource_url: null,
        environment: "test",
      });
      const res = await handle(new Request(METADATA_URL));
      expect(res.status).toBe(404);
    } finally {
      if (saved !== undefined) {
        process.env.SCHEMAVAULTS_RESOURCE_URL = saved;
      }
    }
  });
});
