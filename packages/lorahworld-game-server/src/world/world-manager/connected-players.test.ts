import { describe, expect, test } from "bun:test";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import type { ISocketAssociation } from "@/SocketUserMap";
import {
  connectedPlayerOf,
  findConnectedPlayer,
  getConnectedPlayer,
  joinedCharacterOf,
  socketIdsPlaying,
  worldsPlayedIn,
} from "./connected-players";

function playing(uid: string, world_id: string, name: string): ISocketAssociation {
  return {
    uid,
    world_id,
    character_id: `${name}-id`,
    character_name: name,
    character_appearance: DefaultCharacterAppearance,
  };
}

const associations: [string, ISocketAssociation][] = [
  ["s-lobby", { uid: "u-lobby", world_id: "lorahworld" }],
  ["s-ada", playing("u-ada", "lorahworld", "Ada")],
  ["s-ada-2", playing("u-ada", "dungeon-1", "Ada")],
  ["s-ada-3", playing("u-ada", "lorahworld", "Ada")],
  ["s-bo", playing("u-bo", "dungeon-1", "Bo")],
];

describe("joinedCharacterOf / connectedPlayerOf", () => {
  test("describe a socket that joined a world", () => {
    expect(joinedCharacterOf(playing("u", "w", "Ada"))).toEqual({
      character_id: "Ada-id",
      character_name: "Ada",
      character_appearance: DefaultCharacterAppearance,
    });
    expect(connectedPlayerOf(playing("u", "w", "Ada"))).toEqual({
      uid: "u",
      world_id: "w",
      character_name: "Ada",
    });
  });

  test("are null for a socket in the lobby, or none", () => {
    expect(joinedCharacterOf({ uid: "u", world_id: "w" })).toBeNull();
    expect(connectedPlayerOf({ uid: "u", world_id: "w" })).toBeNull();
    expect(joinedCharacterOf(undefined)).toBeNull();
    expect(connectedPlayerOf(undefined)).toBeNull();
  });
});

describe("findConnectedPlayer", () => {
  test("finds a playing player by uid or by name in any case", () => {
    expect(findConnectedPlayer(associations, "u-bo")?.character_name).toBe("Bo");
    expect(findConnectedPlayer(associations, "  bO ")).toEqual({
      uid: "u-bo",
      world_id: "dungeon-1",
      character_name: "Bo",
    });
  });

  test("ignores players in the lobby and blank targets", () => {
    expect(findConnectedPlayer(associations, "u-lobby")).toBeNull();
    expect(findConnectedPlayer(associations, "   ")).toBeNull();
    expect(findConnectedPlayer(associations, "nobody")).toBeNull();
  });
});

describe("getConnectedPlayer", () => {
  test("is the first world the player plays in", () => {
    expect(getConnectedPlayer(associations, "u-ada")?.world_id).toBe("lorahworld");
    expect(getConnectedPlayer(associations, "u-lobby")).toBeNull();
  });
});

describe("worldsPlayedIn / socketIdsPlaying", () => {
  test("list each world once, and the sockets in one", () => {
    expect(worldsPlayedIn(associations, "u-ada")).toEqual(["lorahworld", "dungeon-1"]);
    expect(worldsPlayedIn(associations, "nobody")).toEqual([]);
    expect(socketIdsPlaying(associations, "u-ada", "lorahworld")).toEqual(["s-ada", "s-ada-3"]);
    expect(socketIdsPlaying(associations, "u-bo", "lorahworld")).toEqual([]);
  });
});
