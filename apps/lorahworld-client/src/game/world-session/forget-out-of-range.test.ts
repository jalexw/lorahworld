import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import type { AnnounceEntitiesOutOfRangeEvent } from "@lorahworld/common/SocketEvents";
import useMobsStore from "@/stores/useMobsStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import usePlayerEmotesStore from "@/stores/usePlayerEmotesStore";
import usePlayerAppearancesStore from "@/stores/usePlayerAppearancesStore";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { clearWorldScopedStores } from "./clear-world-scoped-stores";
import { forgetEntitiesOutOfRange } from "./forget-out-of-range";
import { LOCAL_PLAYER as LOCAL, mobState } from "./test-fixtures";

const LOCAL_PLAYER: string = LOCAL.uid;

const WORLD = "lorahworld";
const OTHER = crypto.randomUUID();

beforeEach(clearWorldScopedStores);
afterEach(clearWorldScopedStores);

function outOfRange(extra: Partial<AnnounceEntitiesOutOfRangeEvent>): AnnounceEntitiesOutOfRangeEvent {
  return { type: "entitiesOutOfRange", world: WORLD, players: [], mobs: [], server_tick: 9, ...extra };
}

describe("forgetEntitiesOutOfRange", () => {
  test("drops the mobs gone out of range, and only them", () => {
    useJoinedWorldStore.getState().setJoinedWorld(WORLD);
    const gone = mobState(WORLD);
    const near = mobState(WORLD);
    useMobsStore.getState().setMobState(gone);
    useMobsStore.getState().setMobState(near);
    forgetEntitiesOutOfRange(outOfRange({ mobs: [gone.mob_id] }), LOCAL_PLAYER);
    expect(Object.keys(useMobsStore.getState().mobs)).toEqual([near.mob_id]);
  });

  test("forgets where another player is and what they were acting out, but not how they look", () => {
    useJoinedWorldStore.getState().setJoinedWorld(WORLD);
    usePlayerMovementsStore.getState().setPlayerMovement(OTHER, 1, 1, WORLD, [1, 2, 3], [0, 0, 0]);
    usePlayerEmotesStore.getState().startEmote(OTHER, "wave", 0);
    usePlayerAppearancesStore.getState().setPlayerAppearance(OTHER, DefaultCharacterAppearance);
    forgetEntitiesOutOfRange(outOfRange({ players: [OTHER] }), LOCAL_PLAYER);
    expect(usePlayerMovementsStore.getState().player_positions[OTHER]).toBeUndefined();
    expect(usePlayerEmotesStore.getState().emotes[OTHER]).toBeUndefined();
    expect(usePlayerAppearancesStore.getState().appearances[OTHER]).toBeDefined();
    usePlayerAppearancesStore.getState().removePlayerAppearance(OTHER);
  });

  test("never forgets the local player", () => {
    useJoinedWorldStore.getState().setJoinedWorld(WORLD);
    usePlayerMovementsStore.getState().setPlayerMovement(LOCAL_PLAYER, 1, 1, WORLD, [1, 2, 3], [0, 0, 0]);
    forgetEntitiesOutOfRange(outOfRange({ players: [LOCAL_PLAYER] }), LOCAL_PLAYER);
    expect(usePlayerMovementsStore.getState().player_positions[LOCAL_PLAYER]).toBeDefined();
  });

  test("ignores an event from another world, in flight across a swap", () => {
    useJoinedWorldStore.getState().setJoinedWorld("elsewhere");
    const mob = mobState("elsewhere");
    useMobsStore.getState().setMobState(mob);
    forgetEntitiesOutOfRange(outOfRange({ mobs: [mob.mob_id] }), LOCAL_PLAYER);
    expect(useMobsStore.getState().mobs[mob.mob_id]).toBeDefined();
  });
});
