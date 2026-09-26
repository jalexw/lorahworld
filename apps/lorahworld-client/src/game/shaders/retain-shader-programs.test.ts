import { describe, expect, it } from "bun:test";
import {
  retainShaderPrograms,
  type IRetainableShaderProgram,
} from "./retain-shader-programs";

describe("retaining shader programs", () => {
  it("takes one extra use of each program, once", () => {
    const a: IRetainableShaderProgram = { usedTimes: 1 };
    const b: IRetainableShaderProgram = { usedTimes: 3 };
    const retained = new WeakSet<IRetainableShaderProgram>();

    expect(retainShaderPrograms([a, b], retained)).toBe(2);
    expect([a.usedTimes, b.usedTimes]).toEqual([2, 4]);

    const c: IRetainableShaderProgram = { usedTimes: 1 };
    expect(retainShaderPrograms([a, b, c], retained)).toBe(1);
    expect([a.usedTimes, b.usedTimes, c.usedTimes]).toEqual([2, 4, 2]);
  });

  it("keeps a retained program alive after its last material lets go", () => {
    // three.js decrements usedTimes on every disposal and destroys the
    // program when it reaches zero
    const program: IRetainableShaderProgram = { usedTimes: 1 };
    retainShaderPrograms([program], new WeakSet());
    program.usedTimes -= 1;
    expect(program.usedTimes).toBeGreaterThan(0);
  });
});
