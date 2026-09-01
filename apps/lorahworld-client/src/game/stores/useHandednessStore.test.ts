import { beforeEach, describe, expect, test } from "bun:test";
import useHandednessStore from "./useHandednessStore";
import { DEFAULT_HANDEDNESS, type Handedness } from "@/lib/Handedness";

describe("useHandednessStore", () => {
  beforeEach(() => {
    useHandednessStore.getState().setHandedness(DEFAULT_HANDEDNESS);
  });

  test("defaults to right-handed", () => {
    expect(useHandednessStore.getState().handedness).toBe("right");
  });

  test("stores the hand the player picks", () => {
    useHandednessStore.getState().setHandedness("left");
    expect(useHandednessStore.getState().handedness).toBe("left");
    useHandednessStore.getState().setHandedness("right");
    expect(useHandednessStore.getState().handedness).toBe("right");
  });

  test("ignores values outside the handedness schema", () => {
    useHandednessStore.getState().setHandedness("left");
    useHandednessStore
      .getState()
      .setHandedness("ambidextrous" as unknown as Handedness);
    expect(useHandednessStore.getState().handedness).toBe("left");
  });
});
