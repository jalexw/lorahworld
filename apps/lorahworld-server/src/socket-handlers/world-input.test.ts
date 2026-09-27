import { describe, expect, test } from "bun:test";
import { z } from "zod";
import type { WorldManager } from "@/world/WorldManager";
import { createWorldInputHandler } from "./world-input";
import type { ISocketHandlerContext } from "./SocketHandlerContext";

describe("createWorldInputHandler", () => {
  function listener(forwardImpl?: () => void): {
    listen: (request: unknown) => void;
    forwarded: { socket_id: string; request: { slot: number } }[];
  } {
    const forwarded: { socket_id: string; request: { slot: number } }[] = [];
    const handler = createWorldInputHandler({
      event: "dropInventoryItem",
      schema: z.object({ slot: z.number().int() }).strict(),
      forward: (_worlds: WorldManager, socket_id, request): void => {
        forwardImpl?.();
        forwarded.push({ socket_id, request });
      },
    });
    const context = {
      socket: { id: "socket-1", data: {} },
      worlds: {} as WorldManager,
    } as unknown as ISocketHandlerContext;
    return { listen: handler(context), forwarded };
  }

  test("forwards a valid request with the socket id", () => {
    const { listen, forwarded } = listener();
    listen({ slot: 3 });
    expect(forwarded).toEqual([{ socket_id: "socket-1", request: { slot: 3 } }]);
  });

  test("drops a request the schema rejects", () => {
    const { listen, forwarded } = listener();
    listen({ slot: "three" });
    listen(undefined);
    expect(forwarded).toHaveLength(0);
  });

  test("contains an error thrown while forwarding", () => {
    const { listen } = listener(() => {
      throw new Error("world gone");
    });
    expect(() => listen({ slot: 3 })).not.toThrow();
  });
});
