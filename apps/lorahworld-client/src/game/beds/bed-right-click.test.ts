import { describe, expect, test } from "bun:test";
import { createWorldBlock, type WorldBlockDefinition } from "@lorahworld/common/Blocks";
import { describeBedTarget, resolveBedRightClick } from "./bed-right-click";

const bed: WorldBlockDefinition = createWorldBlock("BED", [3, 1, -2]);
const chair: WorldBlockDefinition = createWorldBlock("OAK_CHAIR", [3, 1, -2]);

describe("a right click on a bed", () => {
  test("asks to make the aimed bed the spawn point, whatever is held", () => {
    const blockAt = () => bed;
    expect(resolveBedRightClick({ kind: "block", cell: [3, 1, -2] } as never, blockAt)).toEqual({ cell: [3, 1, -2] });
  });

  test("anything else, or no aim, is no bed", () => {
    expect(resolveBedRightClick({ kind: "block", cell: [3, 1, -2] } as never, () => chair)).toBeNull();
    expect(resolveBedRightClick(null, () => bed)).toBeNull();
  });

  test("the hint offers to set the spawn point — or says it already is", () => {
    expect(describeBedTarget(bed, null, false)).toEqual({ title: "Bed", action: "Right click to set your spawn point" });
    expect(describeBedTarget(bed, null, true)?.action).toBe("Tap Use to set your spawn point");
    expect(describeBedTarget(bed, [3, 1, -2], false)?.title).toBe("Your bed");
    expect(describeBedTarget(bed, [0, 1, -2], false)?.title).toBe("Bed");
    expect(describeBedTarget(chair, null, false)).toBeNull();
  });
});
