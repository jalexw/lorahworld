// Parties.test.ts
//
// Parties end to end on the real server — createGameServer with its party
// controller, socket handlers and in-process worlds — with three players
// connected side by side: an invitation sent and accepted, party chat
// reaching the party alone, a member going away and coming back, and the
// party breaking up as it empties.

import { afterEach, describe, expect, test } from "bun:test";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import type {
  AnnouncePartyMessageEvent,
  AnnouncePartyNoticeEvent,
  AnnouncePartyUpdatedEvent,
  InviteToPartyResponse,
  PartyCommandResponse,
} from "@lorahworld/common/SocketEvents";
import type { Character } from "@lorahworld/common/player";
import { setGameServerLogger } from "@/utils/logger";
import { PARTY_REFUSALS } from "@/parties/party-refusals";
import createLocalGameServer, { type ILocalGameServer } from "./create-local-game-server";
import type { TLocalServerPacket } from "./local-socket-protocol";

setGameServerLogger({ log: () => {}, warn: console.warn, error: console.error, verbose: () => {} });

const LORAH = "11111111-1111-4111-8111-111111111111";
const WREN = "22222222-2222-4222-8222-222222222222";
const BRAM = "33333333-3333-4333-8333-333333333333";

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
  await client.next("playerMoved", (event: { uid: string }) => event.uid === uid);
  return character;
}

const notice = (kind: string) => (event: AnnouncePartyNoticeEvent): boolean =>
  event.notice.kind === kind;

describe("parties on the real server", () => {
  let server: ILocalGameServer | null = null;

  afterEach(async () => {
    await server?.close();
    server = null;
  });

  test("an invitation accepted forms a party that talks among itself, holds an away member's place and breaks up as it empties", async () => {
    server = await createLocalGameServer({ tutorial: false, config: { max_players: 4 } });
    const lorah = connect(server, LORAH);
    const wren = connect(server, WREN);
    const bram = connect(server, BRAM);
    await play(lorah, LORAH, "Lorah");
    await play(wren, WREN, "Wren");
    await play(bram, BRAM, "Bram");

    // Nobody in a party yet
    lorah.emit("queryParty");
    expect(await lorah.next<AnnouncePartyUpdatedEvent>("partyUpdated")).toEqual({
      type: "partyUpdated",
      party: null,
      invites: [],
    });

    // Lorah invites Wren, by name in any case
    expect(await lorah.request<InviteToPartyResponse>("inviteToParty", { to: "wren" })).toEqual({
      ok: true,
      to: { uid: WREN, character_name: "Wren" },
    });
    const invited = await wren.next<AnnouncePartyNoticeEvent>("partyNotice", notice("invite_received"));
    expect(invited.notice).toEqual({ kind: "invite_received", from: { uid: LORAH, character_name: "Lorah" } });
    const offer = await wren.next<AnnouncePartyUpdatedEvent>("partyUpdated", (event) => event.invites.length === 1);
    expect(offer.party).toBeNull();
    expect(offer.invites[0]).toMatchObject({ from: { uid: LORAH }, member_count: 1 });
    const party_id: string = offer.invites[0]!.party_id;
    const forming = await lorah.next<AnnouncePartyUpdatedEvent>("partyUpdated", (event) => event.party !== null);
    expect(forming.party).toMatchObject({ party_id, leader_uid: LORAH, invited: [{ uid: WREN }] });

    // Wren accepts: both see the party of two, playing in the default world
    expect(await wren.request<PartyCommandResponse>("answerPartyInvite", { party_id, accept: true })).toEqual({ ok: true });
    await lorah.next<AnnouncePartyNoticeEvent>("partyNotice", notice("joined"));
    const formed = await wren.next<AnnouncePartyUpdatedEvent>(
      "partyUpdated",
      (event) => (event.party?.members.length ?? 0) === 2,
    );
    expect(formed.party?.members).toEqual([
      { uid: LORAH, character_name: "Lorah", world: DEFAULT_WORLD_ID, online: true },
      { uid: WREN, character_name: "Wren", world: DEFAULT_WORLD_ID, online: true },
    ]);
    expect(formed.invites).toEqual([]);

    // Party chat reaches the party alone
    expect(await wren.request<PartyCommandResponse>("sendPartyMessage", { message: "to the well!" })).toEqual({
      ok: true,
    });
    const heard = await lorah.next<AnnouncePartyMessageEvent>("partyMessage");
    expect(heard).toMatchObject({ party_id, from: { uid: WREN, character_name: "Wren" }, message: "to the well!" });
    await wren.next<AnnouncePartyMessageEvent>("partyMessage");
    expect(bram.received.some((entry) => entry.event === "partyMessage")).toBe(false);
    expect(await bram.request<PartyCommandResponse>("sendPartyMessage", { message: "hello?" })).toEqual({
      ok: false,
      reason: PARTY_REFUSALS.not_in_party,
    });
    // Bram is no leader to remove anyone, and Wren no leader either
    expect(await bram.request<PartyCommandResponse>("removeFromParty", { uid: WREN })).toEqual({
      ok: false,
      reason: PARTY_REFUSALS.not_in_party,
    });
    expect(await wren.request<PartyCommandResponse>("removeFromParty", { uid: LORAH })).toEqual({
      ok: false,
      reason: PARTY_REFUSALS.not_leader,
    });
    // A member cannot be invited elsewhere
    expect(await bram.request<InviteToPartyResponse>("inviteToParty", { to: "Lorah" })).toEqual({
      ok: false,
      reason: PARTY_REFUSALS.already_in_party("Lorah"),
    });

    // Wren's connection drops: Lorah hears she is away, and that she is back
    wren.disconnect();
    await lorah.next<AnnouncePartyNoticeEvent>("partyNotice", notice("away"));
    const awayView = await lorah.next<AnnouncePartyUpdatedEvent>(
      "partyUpdated",
      (event) => event.party?.members.some((member) => !member.online) ?? false,
    );
    expect(awayView.party?.members.find((member) => member.uid === WREN)).toEqual({
      uid: WREN,
      character_name: "Wren",
      online: false,
    });
    const back = connect(server, WREN);
    await lorah.next<AnnouncePartyNoticeEvent>("partyNotice", notice("back"));
    back.emit("queryParty");
    expect((await back.next<AnnouncePartyUpdatedEvent>("partyUpdated")).party?.party_id).toBe(party_id);

    // Lorah leaves: the party of one left breaks up
    expect(await lorah.request<PartyCommandResponse>("leaveParty")).toEqual({ ok: true });
    await back.next<AnnouncePartyNoticeEvent>("partyNotice", notice("left"));
    await back.next<AnnouncePartyNoticeEvent>("partyNotice", notice("disbanded"));
    expect((await back.next<AnnouncePartyUpdatedEvent>("partyUpdated", (event) => event.party === null)).invites).toEqual(
      [],
    );
    expect((await lorah.next<AnnouncePartyUpdatedEvent>("partyUpdated", (event) => event.party === null)).party).toBeNull();
    expect(await lorah.request<PartyCommandResponse>("leaveParty")).toEqual({
      ok: false,
      reason: PARTY_REFUSALS.not_in_party,
    });
  }, 30_000);
});
