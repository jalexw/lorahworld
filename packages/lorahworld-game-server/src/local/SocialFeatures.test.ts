// SocialFeatures.test.ts
//
// The social features end to end on the real server — createGameServer
// with its storage, world manager, socket handlers and in-process worlds —
// with two players connected side by side: the server's player list kept
// current as they come and go, a whisper reaching only its two players,
// and an emote played back to everyone in the world.

import { afterEach, describe, expect, test } from "bun:test";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import type {
  AnnouncePlayerEmotedEvent,
  AnnouncePrivateMessageEvent,
  AnnounceServerPlayerListEvent,
  SendPrivateMessageResponse,
} from "@lorahworld/common/SocketEvents";
import type { Character } from "@lorahworld/common/player";
import { setGameServerLogger } from "@/utils/logger";
import createLocalGameServer, { type ILocalGameServer } from "./create-local-game-server";
import type { TLocalServerPacket } from "./local-socket-protocol";

setGameServerLogger({ log: () => {}, warn: console.warn, error: console.error, verbose: () => {} });

const LORAH = "11111111-1111-4111-8111-111111111111";
const WREN = "22222222-2222-4222-8222-222222222222";

/** A player's connection to the in-process server: what it was sent, and a way to talk. */
function connect(server: ILocalGameServer, uid: string) {
  const received: { event: string; payload: unknown }[] = [];
  const waiters: { event: string; accept: (payload: unknown) => boolean; resolve: (payload: unknown) => void }[] = [];
  const acks = new Map<number, (args: unknown[]) => void>();
  let nextAck = 1;
  const connection = server.sockets.connect({ uid }, (packet: TLocalServerPacket): void => {
    if (packet.type === "event") {
      const payload: unknown = structuredClone(packet.args[0]);
      received.push({ event: packet.event, payload });
      for (const waiter of [...waiters]) {
        if (waiter.event === packet.event && waiter.accept(payload)) {
          waiters.splice(waiters.indexOf(waiter), 1);
          waiter.resolve(payload);
        }
      }
    } else if (packet.type === "ack") {
      acks.get(packet.ack_id)?.(packet.args);
    }
  });
  return {
    received,
    emit(event: string, ...args: unknown[]): void {
      connection.receive({ type: "event", event, args });
    },
    request<T>(event: string, ...args: unknown[]): Promise<T> {
      const ack_id: number = nextAck++;
      return new Promise((resolve): void => {
        acks.set(ack_id, (ackArgs: unknown[]): void => resolve(ackArgs[0] as T));
        connection.receive({ type: "event", event, args, ack_id });
      });
    },
    /** The next `event` (already received or still to come) that `accept`s. */
    next<T>(event: string, accept: (payload: T) => boolean = () => true, timeoutMs = 8_000): Promise<T> {
      const already = received.find((r) => r.event === event && accept(r.payload as T));
      if (already) {
        received.splice(received.indexOf(already), 1);
        return Promise.resolve(already.payload as T);
      }
      return new Promise((resolve, reject): void => {
        const timer = setTimeout(() => reject(new Error(`No '${event}' within ${timeoutMs}ms`)), timeoutMs);
        waiters.push({
          event,
          accept: (payload) => accept(payload as T),
          resolve: (payload) => {
            clearTimeout(timer);
            resolve(payload as T);
          },
        });
      });
    },
    disconnect(): void {
      connection.receive({ type: "disconnect" });
    },
  };
}

type TClient = ReturnType<typeof connect>;

/** Create a character and join the default world with it. */
async function play(client: TClient, uid: string, name: string): Promise<Character> {
  client.emit("createCharacter", { type: "createCharacter", name });
  const { character } = await client.next<{ character: Character }>("characterCreated");
  client.emit("playerJoin", { type: "join", uid, character_id: character.character_id });
  await client.next("worldJoined");
  // `playerSpawned` is announced the tick before the spawn lands; the first
  // movement broadcast is the player standing in the world
  await client.next("playerMoved", (event: { uid: string }) => event.uid === uid);
  return character;
}

const listNames = (list: AnnounceServerPlayerListEvent): string[] =>
  list.players.map((player) => player.character_name ?? `lobby:${player.uid}`).sort();

describe("social features on the real server", () => {
  let server: ILocalGameServer | null = null;

  afterEach(async () => {
    await server?.close();
    server = null;
  });

  test("the player list follows players in, into a world and out", async () => {
    server = await createLocalGameServer({ tutorial: false, config: { max_players: 4 } });
    const lorah = connect(server, LORAH);
    const wren = connect(server, WREN);
    // Both connected, nobody playing yet: one list, sent to both
    const lobby = await lorah.next<AnnounceServerPlayerListEvent>(
      "serverPlayerList",
      (list) => list.players.length === 2,
    );
    expect(lobby.players.every((player) => player.world === undefined)).toBe(true);

    await play(lorah, LORAH, "Lorah");
    const joined = await wren.next<AnnounceServerPlayerListEvent>(
      "serverPlayerList",
      (list) => list.players.some((player) => player.character_name === "Lorah"),
    );
    expect(joined.players.find((player) => player.uid === LORAH)?.world).toBe(DEFAULT_WORLD_ID);
    expect(listNames(joined)).toEqual(["Lorah", `lobby:${WREN}`]);

    lorah.disconnect();
    const left = await wren.next<AnnounceServerPlayerListEvent>(
      "serverPlayerList",
      (list) => list.players.length === 1,
    );
    expect(left.players.map((player) => player.uid)).toEqual([WREN]);
  }, 30_000);

  test("a whisper reaches its two players alone, and an emote the whole world", async () => {
    server = await createLocalGameServer({ tutorial: false, config: { max_players: 4 } });
    const lorah = connect(server, LORAH);
    const wren = connect(server, WREN);
    await play(lorah, LORAH, "Lorah");
    await play(wren, WREN, "Wren");

    // A whisper, by name in any case
    const response = await lorah.request<SendPrivateMessageResponse>("sendPrivateMessage", {
      to: "wren",
      message: "meet me by the well",
    });
    expect(response).toEqual({ ok: true, to: { uid: WREN, character_name: "Wren" } });
    const heard = await wren.next<AnnouncePrivateMessageEvent>("privateMessage");
    expect(heard.from).toEqual({ uid: LORAH, character_name: "Lorah" });
    expect(heard.message).toBe("meet me by the well");
    // The sender's copy comes back the same way
    const echoed = await lorah.next<AnnouncePrivateMessageEvent>("privateMessage");
    expect(echoed.to).toEqual({ uid: WREN, character_name: "Wren" });

    // Refused for someone not playing
    expect(
      await lorah.request<SendPrivateMessageResponse>("sendPrivateMessage", { to: "Brannoc", message: "hi" }),
    ).toEqual({ ok: false, reason: "No player named 'Brannoc' is playing right now." });

    // An emote is played back to everyone in the world, the performer included,
    // with the way they faced
    wren.emit("playEmote", { type: "playEmote", uid: WREN, emote_id: "wave", facing_yaw: 1.5, timestamp: Date.now() });
    const seen = await lorah.next<AnnouncePlayerEmotedEvent>("playerEmoted");
    expect(seen).toMatchObject({ uid: WREN, emote_id: "wave", facing_yaw: 1.5, world: DEFAULT_WORLD_ID });
    const own = await wren.next<AnnouncePlayerEmotedEvent>("playerEmoted");
    expect(own.uid).toBe(WREN);

    // A claim to emote as someone else is stamped with the sender's own uid
    lorah.emit("playEmote", { type: "playEmote", uid: WREN, emote_id: "bow", facing_yaw: 0, timestamp: Date.now() });
    const bow = await wren.next<AnnouncePlayerEmotedEvent>("playerEmoted", (event) => event.emote_id === "bow");
    expect(bow.uid).toBe(LORAH);
  }, 30_000);
});
