import { describe, expect, test } from "bun:test";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import type { ServerPlayerListEntry } from "@/stores/useServerPlayerListStore";
import {
  buildPlayerListRows,
  countPlayersOnline,
  describeWhereabouts,
  describeWorld,
} from "./player-list";

const ME = "11111111-1111-4111-8111-111111111111";

function playing(uid: string, name: string, world?: string, is_admin = false): ServerPlayerListEntry {
  return {
    uid,
    character_id: crypto.randomUUID(),
    character_name: name,
    character_appearance: DefaultCharacterAppearance,
    is_admin,
    ...(world === undefined ? {} : { world }),
  };
}

const lobby = (uid: string): ServerPlayerListEntry => ({ uid, is_admin: false });

describe("buildPlayerListRows", () => {
  const players: ServerPlayerListEntry[] = [
    lobby("99999999-9999-4999-8999-999999999999"),
    playing("44444444-4444-4444-8444-444444444444", "zed", "lorahworld"),
    playing("55555555-5555-4555-8555-555555555555", "Brannoc", "dungeon-abcdefghijkl"),
    playing(ME, "Lorah", "lorahworld"),
    playing("66666666-6666-4666-8666-666666666666", "Ada", "lorahworld", true),
    playing("77777777-7777-4777-8777-777777777777", "Watcher"), // unseen: no world given
  ];
  const rows = buildPlayerListRows(players, ME, "lorahworld");

  test("you first, then your world by name, other worlds, the unsaid, the lobby", () => {
    expect(rows.map((row) => row.character_name)).toEqual([
      "Lorah",
      "Ada",
      "zed",
      "Brannoc",
      "Watcher",
      null,
    ]);
    expect(rows.map((row) => row.whereabouts)).toEqual([
      "here",
      "here",
      "here",
      "other_world",
      "playing",
      "lobby",
    ]);
  });

  test("keeps who is an admin and who is you", () => {
    expect(rows.find((row) => row.character_name === "Ada")?.is_admin).toBe(true);
    expect(rows.filter((row) => row.is_you).map((row) => row.uid)).toEqual([ME]);
  });

  test("says where each one is", () => {
    expect(rows.map(describeWhereabouts)).toEqual([
      "Here",
      "Here",
      "Here",
      "In a dungeon",
      "Playing",
      "In the lobby",
    ]);
  });

  test("counts who is playing out of everyone online", () => {
    expect(countPlayersOnline(rows)).toEqual({ playing: 5, online: 6 });
  });

  test("you are here even when the list does not say where (unseen)", () => {
    const [me] = buildPlayerListRows([playing(ME, "Lorah")], ME, "lorahworld");
    expect(me?.whereabouts).toBe("here");
  });
});

describe("describeWorld", () => {
  test("names the tutorial and dungeons by what they are", () => {
    expect(describeWorld("tutorial")).toBe("the tutorial");
    expect(describeWorld("dungeon-0123456789ab")).toBe("a dungeon");
    expect(describeWorld("lorahworld")).toBe("lorahworld");
  });
});
