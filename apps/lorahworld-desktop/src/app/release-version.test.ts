import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";

const APP_ROOT: string = path.resolve(import.meta.dirname, "../..");

describe("the packaged app's version", () => {
  // The app is the client: it presents the client's version to game servers,
  // and each client version is published as a release of the app
  test("is the client's, not this shell's", async () => {
    const config = (await import(path.join(APP_ROOT, "electron-builder.cjs"))).default as {
      extraMetadata: { version: string };
    };
    const client = JSON.parse(
      readFileSync(path.join(APP_ROOT, "..", "lorahworld-client", "package.json"), "utf8"),
    ) as { version: string };
    expect(config.extraMetadata.version).toBe(client.version);
    expect(config.extraMetadata.version).toMatch(/^\d+\.\d+\.\d+/);
  });
});
