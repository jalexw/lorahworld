import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";

const APPS: string = path.resolve(import.meta.dirname, "../../..");

function devOrRuntimeDependency(app: string, name: string): string | undefined {
  const manifest = JSON.parse(readFileSync(path.join(APPS, app, "package.json"), "utf8")) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  return manifest.dependencies?.[name] ?? manifest.devDependencies?.[name];
}

describe("@schemavaults/auth-server-sdk", () => {
  // The app answers the auth session routes for the client's pages with this
  // package's route handlers: the pages' auth provider and the handlers must
  // be the pair the client itself was built and tested with.
  test("is the version the client uses", () => {
    const client = devOrRuntimeDependency("lorahworld-client", "@schemavaults/auth-server-sdk");
    expect(client).toBeDefined();
    expect(devOrRuntimeDependency("lorahworld-desktop", "@schemavaults/auth-server-sdk")).toBe(
      client,
    );
  });
});
