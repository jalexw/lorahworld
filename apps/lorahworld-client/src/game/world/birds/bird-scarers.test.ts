import { describe, expect, it } from "bun:test";
import { collectBirdScarers, createBirdScarerPool, type IScarerMovement } from "./bird-scarers";

describe("collectBirdScarers", () => {
  it("lists the players in the birds' world, reusing its objects", () => {
    const pool = createBirdScarerPool();
    const movements: Record<string, IScarerMovement> = {
      a: { world: "w", position: [1, 2, 3], sprinting: true },
      b: { world: "elsewhere", position: [9, 9, 9] },
      c: { world: "w", position: [4, 5, 6] },
    };
    const first = collectBirdScarers(movements, "w", pool);
    expect(first.map((scarer) => ({ ...scarer }))).toEqual([
      { x: 1, y: 2, z: 3, sprinting: true },
      { x: 4, y: 5, z: 6, sprinting: false },
    ]);
    const held = first[0];
    const second = collectBirdScarers({ c: movements.c! }, "w", pool);
    expect(second).toHaveLength(1);
    expect(second[0]).toBe(held!);
    expect(collectBirdScarers(movements, null, pool)).toHaveLength(0);
  });
});
