import { beforeEach, describe, expect, test } from "bun:test";
import { prefetchGameCode, resetGameCodePrefetch } from "./prefetchGameCode";

describe("prefetching the game's code", () => {
  beforeEach(() => resetGameCodePrefetch());

  test("loads every part once, however often it is asked", async () => {
    let loads = 0;
    const loader = async (): Promise<void> => {
      loads++;
    };
    await Promise.all([prefetchGameCode([loader, loader]), prefetchGameCode([loader, loader])]);
    await prefetchGameCode([loader, loader]);
    expect(loads).toBe(2);
  });

  test("tries again after a failed fetch, without throwing", async () => {
    let attempts = 0;
    const flaky = async (): Promise<void> => {
      attempts++;
      if (attempts === 1) {
        throw new Error("offline");
      }
    };
    await expect(prefetchGameCode([flaky])).resolves.toBeUndefined();
    await prefetchGameCode([flaky]);
    expect(attempts).toBe(2);
  });
});
