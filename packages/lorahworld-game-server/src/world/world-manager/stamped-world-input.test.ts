import { describe, expect, test } from "bun:test";
import type { TalkToNpcRequest } from "@lorahworld/common/SocketEvents";
import { stampedWorldInput } from "./stamped-world-input";

describe("stampedWorldInput", () => {
  test("replaces the client's uid with the socket's", () => {
    const request = {
      type: "talkToNpc",
      uid: "claimed-by-the-client",
      npc_id: "wren",
      timestamp: 1,
    } as TalkToNpcRequest;
    expect(stampedWorldInput("talkToNpc", request, "the-socket's-uid")).toEqual({
      type: "input",
      kind: "talkToNpc",
      request: { ...request, uid: "the-socket's-uid" },
    });
    // The request handed in is left as it was
    expect(request.uid).toBe("claimed-by-the-client");
  });
});
