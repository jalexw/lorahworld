import { describe, expect, test } from "bun:test";
import { chatOpenDraftForKey } from "./useChatOpenKeyBindings";

describe("chatOpenDraftForKey", () => {
  test("T opens an empty message", () => {
    expect(chatOpenDraftForKey("t")).toBe("");
    expect(chatOpenDraftForKey("T")).toBe("");
  });

  test("Enter opens an empty message", () => {
    expect(chatOpenDraftForKey("Enter")).toBe("");
  });

  test("slash prefills the command prefix", () => {
    expect(chatOpenDraftForKey("/")).toBe("/");
  });

  test("other keys do not open the chat", () => {
    for (const key of ["w", "Escape", "1", " ", "Tab"]) {
      expect(chatOpenDraftForKey(key)).toBeNull();
    }
  });
});
