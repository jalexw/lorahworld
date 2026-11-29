import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { STATIC_EXPORT_MANIFEST_FILE } from "@lorahworld/common/StaticExport";
import { loadStaticExport } from "./load-static-export";

const directories: string[] = [];
async function temporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(path.join(os.tmpdir(), "lorahworld-desktop-export-"));
  directories.push(directory);
  return directory;
}

afterAll(async () => {
  await Promise.all(directories.map((directory) => rm(directory, { recursive: true, force: true })));
});

describe("loadStaticExport", () => {
  test("reads the manifest at the export's root", async () => {
    const root = await temporaryDirectory();
    const manifest = {
      manifest_version: 1,
      client_version: "0.0.38",
      build_id: "abc",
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
    await writeFile(path.join(root, STATIC_EXPORT_MANIFEST_FILE), JSON.stringify(manifest));
    expect(await loadStaticExport(root)).toEqual({ root, manifest } as never);
  });

  test("says how to build an export when there is none", async () => {
    const root = await temporaryDirectory();
    expect(loadStaticExport(root)).rejects.toThrow(/bun run build:static/);
  });

  test("refuses a directory whose manifest it cannot read", async () => {
    const root = await temporaryDirectory();
    await writeFile(path.join(root, STATIC_EXPORT_MANIFEST_FILE), '{"manifest_version":99}');
    expect(loadStaticExport(root)).rejects.toThrow(/static export manifest/);
  });
});
