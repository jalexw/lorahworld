import { describe, expect, test } from "bun:test";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import { DefaultCharacterAppearance } from "@/player";
import createDefaultGameState from "../createDefaultGameState";
import { joinPlayer, validateJoinRequest, type IJoinPlayerLogs } from "./join-player";

const UID = "11111111-1111-4111-8111-111111111111";

function joinRequest(uid: string = UID): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: "Lorah",
      appearance: DefaultCharacterAppearance,
    },
  } as WorldJoinRequest;
}

function recordingLogs(): IJoinPlayerLogs & { inventory: TInventoryLogEntry[] } {
  const inventory: TInventoryLogEntry[] = [];
  return {
    inventory,
    logQuest: (): void => {},
    logSpawnPoint: (): void => {},
    logInventory: (entry: TInventoryLogEntry): void => {
      inventory.push(entry);
    },
  };
}

describe("validateJoinRequest", () => {
  test("returns the uid of a well-formed join", () => {
    expect(validateJoinRequest(joinRequest())).toBe(UID);
  });

  test("refuses an invalid uid or character", () => {
    expect(() => validateJoinRequest({ ...joinRequest(), uid: "nope" })).toThrow(TypeError);
    const request = joinRequest();
    expect(() =>
      validateJoinRequest({ ...request, character: { ...request.character, character_id: "nope" } }),
    ).toThrow(TypeError);
  });
});

describe("joinPlayer", () => {
  test("adds the player in a new state, leaving the old one's player list alone", () => {
    const state = createDefaultGameState("example");
    const joined = joinPlayer(state, joinRequest(), recordingLogs());
    expect(joined).not.toBe(state);
    expect(joined.users).toEqual([UID]);
    expect(state.users).toEqual([]);
    expect(joined.player_character_names[UID]).toBe("Lorah");
  });

  test("dresses the newcomer for everyone, and everyone already there for them", () => {
    const OTHER = "22222222-2222-4222-8222-222222222222";
    const logs = recordingLogs();
    const state = joinPlayer(createDefaultGameState("example"), joinRequest(OTHER), recordingLogs());
    joinPlayer(state, joinRequest(), logs);
    expect(logs.inventory).toEqual([
      { kind: "inventoryUpdated", uid: UID },
      { kind: "equipmentUpdated", uid: UID },
      { kind: "equipmentUpdated", uid: OTHER, to_uid: UID },
    ]);
  });

  test("refuses a player already in the game", () => {
    const state = joinPlayer(createDefaultGameState("example"), joinRequest(), recordingLogs());
    expect(() => joinPlayer(state, joinRequest(), recordingLogs())).toThrow(/already in the game/);
  });
});
