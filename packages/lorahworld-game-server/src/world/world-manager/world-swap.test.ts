import { describe, expect, test } from "bun:test";
import type { IPortalContact } from "@lorahworld/common/GameState";
import {
  mayStartWorldSwap,
  portalWorldSwapRequest,
  type IInitiateWorldSwapOpts,
  type IWorldSwapGuards,
} from "./world-swap";

const swap: IInitiateWorldSwapOpts = {
  uid: "u",
  from_world_id: "lorahworld",
  to_world_id: "dungeon-1",
  reason: "test",
};

const open: IWorldSwapGuards = {
  tutorial_world_id: "tutorial",
  isClosing: () => false,
  isPending: () => false,
};

describe("mayStartWorldSwap", () => {
  test("lets a swap into another world start", () => {
    expect(mayStartWorldSwap(swap, open)).toBe(true);
    expect(mayStartWorldSwap(swap, { ...open, tutorial_world_id: null })).toBe(true);
  });

  test("refuses the same world, the tutorial, a world being deleted and a second swap", () => {
    expect(mayStartWorldSwap({ ...swap, to_world_id: "lorahworld" }, open)).toBe(false);
    expect(mayStartWorldSwap({ ...swap, to_world_id: "tutorial" }, open)).toBe(false);
    expect(mayStartWorldSwap(swap, { ...open, isClosing: (id) => id === "dungeon-1" })).toBe(
      false,
    );
    expect(mayStartWorldSwap(swap, { ...open, isPending: (uid) => uid === "u" })).toBe(false);
  });
});

describe("portalWorldSwapRequest", () => {
  test("resolves a contact to the world it happened in, keeping only what it said", () => {
    const contact = { uid: "u", destination_world_id: "dungeon-1" } as IPortalContact;
    expect(portalWorldSwapRequest("lorahworld", contact)).toEqual({
      uid: "u",
      from_world_id: "lorahworld",
      destination_world_id: "dungeon-1",
    });
    expect(
      portalWorldSwapRequest("lorahworld", { ...contact, arrival_position: [1, 2, 3] }),
    ).toEqual({
      uid: "u",
      from_world_id: "lorahworld",
      destination_world_id: "dungeon-1",
      arrival_position: [1, 2, 3],
    });
  });
});
