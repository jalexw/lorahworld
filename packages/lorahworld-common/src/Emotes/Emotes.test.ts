import { describe, expect, test } from "bun:test";
import {
  EMOTES,
  emoteCooldownTicks,
  emoteIds,
  findEmoteByName,
  isEmoteCooldownOver,
  isEmoteId,
  listEmotes,
} from "./index";

describe("emote registry", () => {
  test("every id has its definition, keyed by its own id", () => {
    for (const emote_id of emoteIds) {
      expect(EMOTES[emote_id].id).toBe(emote_id);
    }
    expect(Object.keys(EMOTES).sort()).toEqual([...emoteIds].sort());
  });

  test("lists every emote in the menu's order", () => {
    expect(listEmotes().map((emote) => emote.id)).toEqual([...emoteIds]);
  });

  test("every emote is named, described and worded for the chat", () => {
    for (const emote of listEmotes()) {
      expect(emote.display_name.length).toBeGreaterThan(0);
      expect(emote.description.length).toBeGreaterThan(0);
      // "Wren waves." — a sentence that ends like one
      expect(emote.chat_action).toMatch(/[.!]$/);
    }
  });

  test("no name answers for two emotes", () => {
    const names: string[] = listEmotes().flatMap((emote) => [emote.id, ...emote.aliases]);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) {
      // The chat lowercases what it is given before it looks a name up
      expect(name).toBe(name.toLowerCase());
      expect(name).not.toMatch(/\s/);
    }
  });

  test("a looping emote is a whole-body one (moving breaks it off)", () => {
    for (const emote of listEmotes()) {
      if (emote.playback === "loop") {
        expect(emote.upper_body).toBe(false);
      }
    }
  });

  test("finds an emote by its id or an alias, in any case", () => {
    expect(findEmoteByName("wave")?.id).toBe("wave");
    expect(findEmoteByName("  Hello ")?.id).toBe("wave");
    expect(findEmoteByName("JIG")?.id).toBe("dance");
    expect(findEmoteByName("moonwalk")).toBeNull();
    expect(findEmoteByName("   ")).toBeNull();
  });

  test("isEmoteId only takes registered ids", () => {
    expect(isEmoteId("sit")).toBe(true);
    expect(isEmoteId("hello")).toBe(false);
    expect(isEmoteId(3)).toBe(false);
  });
});

describe("emote cooldown", () => {
  test("is a second of ticks", () => {
    expect(emoteCooldownTicks(40)).toBe(40);
    expect(emoteCooldownTicks(20)).toBe(20);
  });

  test("a first emote is always allowed", () => {
    expect(isEmoteCooldownOver(null, 0, 40)).toBe(true);
  });

  test("the next one waits out the cooldown", () => {
    expect(isEmoteCooldownOver(100, 120, 40)).toBe(false);
    expect(isEmoteCooldownOver(100, 139, 40)).toBe(false);
    expect(isEmoteCooldownOver(100, 140, 40)).toBe(true);
  });
});
