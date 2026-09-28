import { describe, expect, test } from "bun:test";
import { pageShowsServerChatInline } from "./inline-server-chat-pages";

describe("pageShowsServerChatInline", () => {
  test("the lobby shows the chat panel itself", () => {
    expect(pageShowsServerChatInline("/game/lobby")).toBe(true);
  });

  test("ignores the query string, hash and trailing slash", () => {
    expect(pageShowsServerChatInline("/game/lobby/")).toBe(true);
    expect(pageShowsServerChatInline("/game/lobby?debug=1")).toBe(true);
    expect(pageShowsServerChatInline("/game/lobby#chat")).toBe(true);
  });

  test("the other dashboard pages rely on the top bar's chat sheet", () => {
    expect(pageShowsServerChatInline("/game/characters")).toBe(false);
    expect(pageShowsServerChatInline("/game/character-editor")).toBe(false);
    expect(pageShowsServerChatInline("/game/worlds")).toBe(false);
    expect(pageShowsServerChatInline("/game/lobbyist")).toBe(false);
    expect(pageShowsServerChatInline(null)).toBe(false);
  });
});
