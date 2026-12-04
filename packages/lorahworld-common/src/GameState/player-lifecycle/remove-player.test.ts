import { describe, expect, test } from "bun:test";
import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import { DefaultCharacterAppearance } from "@/player";
import createDefaultGameState from "../createDefaultGameState";
import type { IPlayerStateSnapshot } from "../player-persistence";
import { joinPlayer } from "./join-player";
import { removePlayer } from "./remove-player";

const UID = "11111111-1111-4111-8111-111111111111";

function joinedState() {
  const request = {
    type: "join",
    uid: UID,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: UID,
      name: "Lorah",
      appearance: DefaultCharacterAppearance,
    },
  } as WorldJoinRequest;
  const ignore = (): void => {};
  return joinPlayer(createDefaultGameState("example"), request, {
    logQuest: ignore,
    logSpawnPoint: ignore,
    logInventory: ignore,
  });
}

describe("removePlayer", () => {
  test("snapshots what the player carried, then forgets them", () => {
    const state = joinedState();
    const snapshots: IPlayerStateSnapshot[] = [];
    removePlayer(state, UID, {
      logSnapshot: (snapshot): void => {
        snapshots.push(snapshot);
      },
      logBlockEdit: (): void => {},
    });
    expect(snapshots).toHaveLength(1);
    expect(state.users).toEqual([]);
    expect(state.player_inventories[UID]).toBeUndefined();
    expect(state.player_character_names[UID]).toBeUndefined();
  });

  test("tells the room to clear the cracks of a break in progress", () => {
    const state = joinedState();
    state.block_breaking[UID] = { position: [1, 2, 3] } as (typeof state.block_breaking)[string];
    const edits: TBlockEditLogEntry[] = [];
    removePlayer(state, UID, {
      logSnapshot: (): void => {},
      logBlockEdit: (entry): void => {
        edits.push(entry);
      },
    });
    expect(edits).toEqual([{ kind: "blockBreakingStopped", position: [1, 2, 3], by_uid: UID }]);
    expect(state.block_breaking[UID]).toBeUndefined();
  });

  test("refuses an invalid uid", () => {
    expect(() =>
      removePlayer(joinedState(), "nope", { logSnapshot: () => {}, logBlockEdit: () => {} }),
    ).toThrow(TypeError);
  });
});
