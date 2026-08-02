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
  data: { uid?: string; username?: string; appearance?: unknown };
  handlers: Map<string, (arg: unknown) => void>;
  emitted: { event: string; payload: unknown }[];
  on(event: string, handler: (arg: unknown) => void): void;
  emit(event: string, payload: unknown): void;
}

function fakeSocket(authedUid: string | undefined, id = "socket-1"): FakeSocket {
  return {
    id,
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

/**
 * Stand-in for the server's runtime config: the shared wire fields (only a
 * subset matters to these tests) plus the server-private insecure-auth flag
 * that must never be announced to clients.
 */
const FAKE_RUNTIME_CONFIG = {
  server_name: "test-server",
  tickrate: 25,
  dangerously_allow_insecure_uid_auth: true,
} as const;

/** Wire up handlers and return the fake server/socket plus event triggers. */
function setup(authedUid: string | undefined): {
  socket: FakeSocket;
  serverEmitted: { event: string; payload: unknown }[];
  connectedSockets: Map<string, FakeSocket>;
  joinCalls: JoinGameRequest[];
  triggerJoin: (req: JoinGameRequest) => void;
  trigger: (event: string, arg?: unknown) => void;
} {
  const joinCalls: JoinGameRequest[] = [];
  const worlds = {
    join: (_socket: unknown, req: JoinGameRequest): Promise<void> => {
      joinCalls.push(req);
      return Promise.resolve();
    },
  } as unknown as WorldManager;

  const serverEmitted: { event: string; payload: unknown }[] = [];
  const connectedSockets = new Map<string, FakeSocket>();
  let connectionHandler: ((socket: unknown) => void) | undefined;
  const server = {
    config: FAKE_RUNTIME_CONFIG,
    sockets: { sockets: connectedSockets },
    on: (event: string, handler: (socket: unknown) => void): void => {
      if (event === "connection") {
        connectionHandler = handler;
      }
    },
    emit: (event: string, payload: unknown): void => {
      serverEmitted.push({ event, payload });
    },
  } as unknown as LorahworldServer;

  setupConnectionHandlers(server, worlds);
  if (!connectionHandler) {
    throw new Error("connection handler was not registered");
  }

  const socket = fakeSocket(authedUid);
  connectedSockets.set(socket.id, socket);
  connectionHandler(socket);

  const trigger = (event: string, arg?: unknown): void => {
    const handler = socket.handlers.get(event);
    if (!handler) {
      throw new Error(`${event} handler was not registered`);
    }
    handler(arg);
  };

  return {
    socket,
    serverEmitted,
    connectedSockets,
    joinCalls,
    triggerJoin: (req) => trigger("playerJoin", req),
    trigger,
  };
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

describe("setupConnectionHandlers playerJoinedServer announcement", () => {
  test("announces the join server-wide and binds the identity to the socket", async () => {
    const { socket, serverEmitted, triggerJoin } = setup(AUTHED_UID);
    triggerJoin(joinRequest(AUTHED_UID));
    await flush();
    const announcement = serverEmitted.find((e) => e.event === "playerJoinedServer");
    expect(announcement).toBeDefined();
    expect(announcement!.payload).toEqual({
      type: "playerJoinedServer",
      uid: AUTHED_UID,
      username: "player_one",
    });
    expect(socket.data.username).toBe("player_one");
  });

  test("does not announce a rejected join", async () => {
    const { serverEmitted, triggerJoin } = setup(AUTHED_UID);
    triggerJoin(joinRequest(OTHER_UID));
    await flush();
    expect(serverEmitted.find((e) => e.event === "playerJoinedServer")).toBeUndefined();
  });
});

describe("setupConnectionHandlers queryServerConfig", () => {
  test("answers with the wire config, stripping server-private flags", () => {
    const { socket, trigger } = setup(AUTHED_UID);
    trigger("queryServerConfig");
    const reply = socket.emitted.find((e) => e.event === "serverConfig");
    expect(reply).toBeDefined();
    const payload = reply!.payload as {
      type: string;
      server_timestamp: number;
      config: Record<string, unknown>;
    };
    expect(payload.type).toBe("serverConfig");
    expect(payload.server_timestamp).toBeGreaterThan(0);
    expect(payload.config["server_name"]).toBe("test-server");
    expect(payload.config["tickrate"]).toBe(25);
    expect(payload.config).not.toHaveProperty("dangerously_allow_insecure_uid_auth");
  });
});

describe("setupConnectionHandlers queryServerPlayerList", () => {
  test("lists connected players, deduplicated by uid", async () => {
    const { socket, connectedSockets, trigger, triggerJoin } = setup(AUTHED_UID);

    // A second socket sharing the authed uid (same player, two tabs) and a
    // third socket for a different player that has not joined a world yet.
    connectedSockets.set("socket-2", fakeSocket(AUTHED_UID, "socket-2"));
    connectedSockets.set("socket-3", fakeSocket(OTHER_UID, "socket-3"));

    triggerJoin(joinRequest(AUTHED_UID));
    await flush();

    trigger("queryServerPlayerList");
    const reply = socket.emitted.find((e) => e.event === "serverPlayerList");
    expect(reply).toBeDefined();
    const payload = reply!.payload as {
      type: string;
      server_timestamp: number;
      players: readonly { uid: string; username?: string }[];
    };
    expect(payload.type).toBe("serverPlayerList");
    expect(payload.players).toHaveLength(2);
    const joined = payload.players.find((p) => p.uid === AUTHED_UID);
    expect(joined?.username).toBe("player_one");
    const anonymous = payload.players.find((p) => p.uid === OTHER_UID);
    expect(anonymous).toBeDefined();
    expect(anonymous).not.toHaveProperty("username");
  });
});
