import { describe, expect, test } from "bun:test";
import type { AnnouncePrivateMessageEvent } from "@lorahworld/common/SocketEvents";
import { formatWhisperPrefix, parseWhisperArguments, whisperFromEvent } from "./whispers";

const ME = { uid: "22222222-2222-2222-2222-222222222222", character_name: "Lorah" };
const WREN = { uid: "33333333-3333-3333-3333-333333333333", character_name: "Sir Wren" };

function whisper(from: typeof ME, to: typeof ME): AnnouncePrivateMessageEvent {
  return { type: "privateMessage", server_timestamp: 1, from, to, message: "hello" };
}

describe("whisperFromEvent", () => {
  test("a whisper to me is from the other player", () => {
    expect(whisperFromEvent(whisper(WREN, ME), ME.uid)).toEqual({
      direction: "incoming",
      party: WREN,
      text: "hello",
    });
  });

  test("my own whisper, echoed back, is to the other player", () => {
    expect(whisperFromEvent(whisper(ME, WREN), ME.uid)).toEqual({
      direction: "outgoing",
      party: WREN,
      text: "hello",
    });
  });
});

describe("formatWhisperPrefix", () => {
  test("says which way it went", () => {
    expect(formatWhisperPrefix("incoming", WREN)).toBe("From Sir Wren:");
    expect(formatWhisperPrefix("outgoing", WREN)).toBe("To Sir Wren:");
  });
});

describe("parseWhisperArguments", () => {
  const online = ["Lorah", "Sir Wren", "Sir"];

  test("a one-word name, then the message", () => {
    expect(parseWhisperArguments(["Lorah", "meet", "me"], online)).toEqual({
      ok: true,
      to: "Lorah",
      message: "meet me",
    });
  });

  test("the longest online name the words start with, in any case", () => {
    expect(parseWhisperArguments(["sir", "wren", "over", "here"], online)).toEqual({
      ok: true,
      to: "Sir Wren",
      message: "over here",
    });
  });

  test("a shorter name when the longer one would leave nothing to say", () => {
    expect(parseWhisperArguments(["Sir", "Wren"], online)).toEqual({
      ok: true,
      to: "Sir",
      message: "Wren",
    });
  });

  test("a quoted name as written", () => {
    expect(parseWhisperArguments(['"Dame', 'Ilsa"', "hi", "there"], online)).toEqual({
      ok: true,
      to: "Dame Ilsa",
      message: "hi there",
    });
  });

  test("nobody online by that name: the first word, for the server to judge", () => {
    expect(parseWhisperArguments(["Nobody", "hi"], online)).toEqual({
      ok: true,
      to: "Nobody",
      message: "hi",
    });
  });

  test("no message, or no name, is no whisper", () => {
    expect(parseWhisperArguments([], online)).toEqual({ ok: false });
    expect(parseWhisperArguments(["Lorah"], online)).toEqual({ ok: false });
    expect(parseWhisperArguments(['"Sir', 'Wren"'], online)).toEqual({ ok: false });
  });
});
