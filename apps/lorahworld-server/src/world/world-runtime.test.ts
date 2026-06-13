import { describe, expect, test } from "bun:test";
import { resolveWorkerUrl } from "./world-runtime";

describe("resolveWorkerUrl", () => {
  test("uses the TypeScript worker source in development (file present)", () => {
    // Resolved relative to this module, where world.worker.ts is a sibling.
    const url = resolveWorkerUrl();
    expect(url.href.endsWith("world.worker.ts")).toBe(true);
  });

  test("falls back to the bundled .js chunk when no source is present", () => {
    const url = resolveWorkerUrl("file:///nonexistent/dir/index.js");
    expect(url.href.endsWith("world.worker.js")).toBe(true);
    expect(url.href).toBe("file:///nonexistent/dir/world.worker.js");
  });
});
