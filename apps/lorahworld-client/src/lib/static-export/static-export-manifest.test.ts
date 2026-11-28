import { describe, expect, test } from "bun:test";
import {
  buildStaticExportManifest,
  type StaticExportManifestInput,
} from "./static-export-manifest";

const INPUT: StaticExportManifestInput = {
  clientVersion: "0.0.38",
  buildId: "abc123",
  siteUrl: undefined,
  clientAppId: "lorahworld-client",
  environment: "production",
  authServerUrl: "https://auth.example",
  sessionRoutes: {
    token: "/auth/session/token",
    whoami: "/auth/session/whoami",
    logout: "/auth/session/logout",
  },
};

describe("buildStaticExportManifest", () => {
  test("the pages are served under the production site's origin by default", () => {
    const manifest = buildStaticExportManifest(INPUT);
    expect(manifest.site_origin).toBe("https://lorahworld.jalexw.ca");
    expect(manifest.auth).toEqual({
      client_app_id: "lorahworld-client",
      environment: "production",
      auth_server_url: "https://auth.example",
      session_routes: INPUT.sessionRoutes,
    });
    expect(manifest.client_version).toBe("0.0.38");
    expect(manifest.build_id).toBe("abc123");
  });

  test("SITE_URL moves the origin; its path and trailing slash are dropped", () => {
    expect(
      buildStaticExportManifest({ ...INPUT, siteUrl: "https://play.example/some/page/" })
        .site_origin,
    ).toBe("https://play.example");
  });

  test("refuses what a host could not read", () => {
    expect(() => buildStaticExportManifest({ ...INPUT, siteUrl: "not a url" })).toThrow(
      /SITE_URL/,
    );
    expect(() => buildStaticExportManifest({ ...INPUT, environment: "prod" })).toThrow();
    expect(() => buildStaticExportManifest({ ...INPUT, clientAppId: "" })).toThrow();
  });
});
