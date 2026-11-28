import { describe, expect, test } from "bun:test";
import {
  STATIC_EXPORT_MANIFEST_VERSION,
  parseStaticExportManifest,
  type StaticExportManifest,
} from "./StaticExportManifest";

const MANIFEST: StaticExportManifest = {
  manifest_version: STATIC_EXPORT_MANIFEST_VERSION,
  client_version: "0.0.38",
  build_id: "abc123",
  site_origin: "https://lorahworld.example",
  auth: {
    client_app_id: "lorahworld-client",
    environment: "production",
    auth_server_url: "https://auth.example",
    session_routes: {
      token: "/auth/session/token",
      whoami: "/auth/session/whoami",
      logout: "/auth/session/logout",
    },
  },
};

describe("parseStaticExportManifest", () => {
  test("reads back what the static build wrote", () => {
    expect(parseStaticExportManifest(JSON.stringify(MANIFEST))).toEqual(MANIFEST);
  });

  test("refuses text that is not JSON", () => {
    expect(() => parseStaticExportManifest("<html>")).toThrow(/not valid JSON/);
  });

  test("refuses a manifest of another version", () => {
    const newer = { ...MANIFEST, manifest_version: STATIC_EXPORT_MANIFEST_VERSION + 1 };
    expect(() => parseStaticExportManifest(JSON.stringify(newer))).toThrow(
      /static export manifest/,
    );
  });

  test("the site origin carries no path: the pages are served from its root", () => {
    for (const site_origin of [
      "https://lorahworld.example/",
      "https://lorahworld.example/game",
      "lorahworld.example",
    ]) {
      expect(() =>
        parseStaticExportManifest(JSON.stringify({ ...MANIFEST, site_origin })),
      ).toThrow();
    }
    const withPort = { ...MANIFEST, site_origin: "http://localhost:4268" };
    expect(parseStaticExportManifest(JSON.stringify(withPort)).site_origin).toBe(
      "http://localhost:4268",
    );
  });

  test("session routes are paths on the site's own origin", () => {
    const elsewhere = {
      ...MANIFEST,
      auth: {
        ...MANIFEST.auth,
        session_routes: { ...MANIFEST.auth.session_routes, token: "https://evil.example/token" },
      },
    };
    expect(() => parseStaticExportManifest(JSON.stringify(elsewhere))).toThrow();
  });
});
