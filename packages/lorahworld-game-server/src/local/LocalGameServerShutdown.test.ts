// LocalGameServerShutdown.test.ts
//
// The autosave and the graceful shutdown end to end, on the local game
// server: a real world's game loop, the world manager and the in-memory
// storage, driven over a connection opened straight on the socket server.

import { afterEach, describe, expect, test } from "bun:test";
import type { PersistedCharacterState } from "@lorahworld/common/player";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import { DEFAULT_SHUTDOWN_ANNOUNCEMENT } from "@/create-game-server";
import { setGameServerLogger } from "@/utils/logger";
import { SERVER_SHUTTING_DOWN_JOIN_REJECTION } from "@/world/WorldManager";
import createLocalGameServer, { type ILocalGameServer } from "./create-local-game-server";
import type { ILocalServerConnection } from "./LocalSocketServer";

const UID = "22222222-2222-4222-8222-222222222222" as const;

setGameServerLogger({ log: () => {}, warn: () => {}, error: () => {}, verbose: () => {} });

interface IReceivedEvent {
  event: string;
  payload: unknown;
}

/** A client connected straight to the server, recording what it is sent. */
function connect(server: ILocalGameServer) {
  const received: IReceivedEvent[] = [];
  const connection: ILocalServerConnection = server.sockets.connect({ uid: UID }, (packet) => {
    if (packet.type === "event") {
      received.push({ event: packet.event, payload: packet.args[0] });
    }
  });
  const emit = (event: string, payload: unknown): void =>
    connection.receive({ type: "event", event, args: [payload] });
  const next = async (event: string, timeoutMs: number = 5_000): Promise<unknown> => {
    const deadline: number = Date.now() + timeoutMs;
    let seen: number = received.length;
    for (;;) {
      const found = received.slice(seen).find((e) => e.event === event);
      if (found) {
        return found.payload;
      }
      seen = received.length;
      if (Date.now() > deadline) {
        throw new Error(`No '${event}' within ${timeoutMs}ms.`);
      }
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  };
  return { received, emit, next };
}

/**
 * Create a character and play it in the default world until it stands in
 * it: its first movement, the tick after the one announcing its spawn
 * (where it has no position yet).
 */
async function joinAsNewCharacter(client: ReturnType<typeof connect>, name: string): Promise<string> {
  const created = client.next("characterCreated");
  client.emit("createCharacter", { type: "createCharacter", name });
  const { character } = (await created) as { character: { character_id: string } };
  const spawned = client.next("playerSpawned");
  client.emit("playerJoin", { type: "join", uid: UID, character_id: character.character_id });
  await spawned;
  await client.next("playerMoved");
  return character.character_id;
}

async function waitForSavedState(
  server: ILocalGameServer,
  character_id: string,
  timeoutMs: number = 5_000,
): Promise<PersistedCharacterState> {
  const deadline: number = Date.now() + timeoutMs;
  for (;;) {
    const saved = await server.storage.characterStates.get(character_id);
    if (saved) {
      return saved;
    }
    if (Date.now() > deadline) {
      throw new Error(`Nothing saved for character '${character_id}' within ${timeoutMs}ms.`);
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

describe("autosave and graceful shutdown on the local game server", () => {
  let server: ILocalGameServer | null = null;

  afterEach(async () => {
    await server?.close();
    server = null;
  });

  test("an autosave writes the state of a player who is still in the world", async () => {
    server = await createLocalGameServer({ tutorial: false });
    const client = connect(server);
    const character_id: string = await joinAsNewCharacter(client, "Saver");
    expect(await server.storage.characterStates.get(character_id)).toBeNull();

    expect(server.instance.worlds.autosaveNow()).toBe(1);
    const saved: PersistedCharacterState = await waitForSavedState(server, character_id);
    expect(saved.location?.world_id).toBe(DEFAULT_WORLD_ID);
    expect(saved.vitals).not.toBeNull();
  }, 20_000);

  test("a shutdown tells the players, saves them, and refuses joins after", async () => {
    server = await createLocalGameServer({ tutorial: false });
    const client = connect(server);
    const character_id: string = await joinAsNewCharacter(client, "Stayer");
    expect(await server.storage.characterStates.get(character_id)).toBeNull();

    const summary = await server.instance.shutdown();
    expect(summary).toEqual({ worlds: 1, players: 1 });
    // Everything is written by the time the shutdown resolves
    const saved = await server.storage.characterStates.get(character_id);
    expect(saved?.location?.world_id).toBe(DEFAULT_WORLD_ID);
    expect(saved?.vitals).not.toBeNull();
    expect(
      client.received
        .filter((e) => e.event === "serverMessage")
        .map((e) => (e.payload as { message: string }).message),
    ).toEqual([DEFAULT_SHUTDOWN_ANNOUNCEMENT]);
    // The notice the client's shutdown screen follows, right after the chat line
    const notices = client.received.filter((e) => e.event === "serverShuttingDown");
    expect(notices).toHaveLength(1);
    expect(notices[0]?.payload).toEqual({
      type: "serverShuttingDown",
      server_timestamp: expect.any(Number),
    });
    expect(server.instance.worlds.activeWorldIds).toEqual([]);

    // A second call answers with the first one's result
    expect(await server.instance.shutdown()).toEqual(summary);

    const rejected = client.next("joinRejected");
    client.emit("playerJoin", { type: "join", uid: UID, character_id });
    expect(await rejected).toEqual({ reason: SERVER_SHUTTING_DOWN_JOIN_REJECTION });
    expect(server.instance.worlds.activeWorldIds).toEqual([]);
  }, 20_000);
});
