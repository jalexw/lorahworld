import { describe, expect, test } from "bun:test";
import { getManaBarFill } from "./mana-bar";

describe("getManaBarFill", () => {
  test("full mana fills the whole bar in bright blue", () => {
    const fill = getManaBarFill(100, 100);
    expect(fill.fraction).toBe(1);
    expect(fill.colorClassName).toBe("bg-blue-500");
  });

  test("fraction tracks the mana ratio", () => {
    expect(getManaBarFill(50, 100).fraction).toBe(0.5);
    expect(getManaBarFill(75, 100).fraction).toBe(0.75);
  });

  test("nearly drained mana dims the bar", () => {
    expect(getManaBarFill(20, 100).colorClassName).toBe("bg-blue-800");
    expect(getManaBarFill(26, 100).colorClassName).toBe("bg-blue-500");
  });

  test("clamps out-of-range values", () => {
    expect(getManaBarFill(-5, 100).fraction).toBe(0);
    expect(getManaBarFill(150, 100).fraction).toBe(1);
  });

  test("a zero maximum fills nothing instead of dividing by zero", () => {
    expect(getManaBarFill(10, 0).fraction).toBe(0);
  });
});
