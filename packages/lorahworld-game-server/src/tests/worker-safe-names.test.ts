// worker-safe-names.test.ts
//
// This package runs inside a Web Worker of the page when the game is played
// offline. Under `next dev`, React's Fast Refresh transform takes a call to
// anything named like a hook — `useSomething(...)` — for a hook call and
// wraps the inline callback that makes it; in a worker, where Fast Refresh
// is not installed, that wrapper hands back nothing in the callback's place
// (a `visit is not a function` from deep inside a loop, in dev mode only).
// So nothing here is named like a hook.

import { describe, expect, test } from "bun:test";

/** A call to (or the declaration of) a function React's tooling would take for a hook. */
const HOOK_SHAPED_CALL = /(?<![\w$])use[A-Z0-9][\w$]*\s*\(/g;

describe("the package's source", () => {
  test("calls nothing named like a React hook, which `next dev` would rewrite inside the offline worker", async () => {
    const src = `${__dirname}/..`;
    const found: string[] = [];
    for (const path of new Bun.Glob("**/*.ts").scanSync({ cwd: src })) {
      if (path.endsWith(".test.ts")) {
        continue;
      }
      const source = await Bun.file(`${src}/${path}`).text();
      for (const [call] of source.matchAll(HOOK_SHAPED_CALL)) {
        found.push(`${path}: ${call}`);
      }
    }
    expect(found).toEqual([]);
  });
});
