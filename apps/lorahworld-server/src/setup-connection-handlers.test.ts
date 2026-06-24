import { describe, expect, test } from "bun:test";
import setupConnectionHandlers from "./setup-connection-handlers";
import type { LorahworldServer } from "@/lorahworld-server";
import type { WorldManager } from "@/world/WorldManager";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const AUTHED_UID = "22222222-2222-2222-2222-222222222222";
const OTHER_UID = "33333333-3333-3333-3333-333333333333";

const joinRequest = (uid: string): JoinGameRequest => ({
  type: "join",
  uid,
  username: "player_one",
});

interface FakeSocket {
  id: string;
  data: { uid?: string };
  handlers: Map<string, (arg: unknown) => void>;
  emitted: { event: string; payload: unknown }[];
  on(event: string, handler: (arg: unknown) => void): void;
  emit(event: string, payload: unknown): void;
}

function fakeSocket(authedUid: string | undefined): FakeSocket {
  return {
    id: "socket-1",
    data: { uid: authedUid },
    handlers: new Map(),
    emitted: [],
    on(event, handler) {
      this.handlers.set(event, handler);
    },
    emit(event, payload) {
      this.emitted.push({ event, payload });
    },
  };
}

/** Wire up handlers and return the per-socket `playerJoin` handler + a join spy. */
function setup(authedUid: string | undefined): {
  socket: FakeSocket;
  joinCalls: JoinGameRequest[];
  triggerJoin: (req: JoinGameRequest) => void;
} {
  const joinCalls: JoinGameRequest[] = [];
  const worlds = {
    join: (_socket: unknown, req: JoinGameRequest): Promise<void> => {
      joinCalls.push(req);
      return Promise.resolve();
    },
  } as unknown as WorldManager;

  let connectionHandler: ((socket: unknown) => void) | undefined;
  const server = {
    on: (event: string, handler: (socket: unknown) => void): void => {
      if (event === "connection") {
        connectionHandler = handler;
      }
    },
  } as unknown as LorahworldServer;

  setupConnectionHandlers(server, worlds);
  if (!connectionHandler) {
    throw new Error("connection handler was not registered");
  }

  const socket = fakeSocket(authedUid);
  connectionHandler(socket);
  const playerJoin = socket.handlers.get("playerJoin");
  if (!playerJoin) {
    throw new Error("playerJoin handler was not registered");
  }

  return { socket, joinCalls, triggerJoin: (req) => playerJoin(req) };
}

describe("setupConnectionHandlers playerJoin uid enforcement", () => {
  test("joins when the requested uid matches the authenticated uid", async () => {
    const { socket, joinCalls, triggerJoin } = setup(AUTHED_UID);
    triggerJoin(joinRequest(AUTHED_UID));
    await flush();
    expect(joinCalls).toHaveLength(1);
    expect(joinCalls[0]!.uid).toBe(AUTHED_UID);
    expect(socket.emitted.find((e) => e.event === "joinRejected")).toBeUndefined();
  });

  test("rejects when the requested uid does not match the authenticated uid", async () => {
    const { socket, joinCalls, triggerJoin } = setup(AUTHED_UID);
    triggerJoin(joinRequest(OTHER_UID));
    await flush();
    expect(joinCalls).toHaveLength(0);
    const rejection = socket.emitted.find((e) => e.event === "joinRejected");
    expect(rejection).toBeDefined();
  });

  test("rejects when the socket has no authenticated uid", async () => {
    const { joinCalls, socket, triggerJoin } = setup(undefined);
    triggerJoin(joinRequest(AUTHED_UID));
    await flush();
    expect(joinCalls).toHaveLength(0);
    expect(socket.emitted.find((e) => e.event === "joinRejected")).toBeDefined();
  });
});
