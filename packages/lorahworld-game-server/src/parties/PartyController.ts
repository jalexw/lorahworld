// PartyController.ts
//
// The parties' side of the server's main thread: the party book's changes
// told to the players they concern — `partyNotice`s for their chat, a
// fresh `partyUpdated` to whoever's view changed (only when it did), each
// to every connection of the player — and to their worlds, which hear each
// player's party (WorldManager.setPlayerParty; a world joined later hears
// it with the join). It also carries party chat, keeps the members' names
// and worlds current as players move (onPlayersChanged, debounced like the
// player list), holds an away member's place while they reconnect, and
// times the invitations and away members out.

import type { ILogger } from "@lorahworld/common/ILogger";
import type { PartyPlayer } from "@lorahworld/common/Parties";
import type { AnnouncePartyUpdatedEvent } from "@lorahworld/common/SocketEvents";
import { getGameModeDefinition } from "@lorahworld/common/GameModes";
import type { IGameServer, IGameServerSocket } from "@/transport/GameServerTransport";
import type { WorldManager } from "@/world/WorldManager";
import { PartyBook } from "./PartyBook";
import type { IPartyBookChanges, TPartyBookResult } from "./party-book-types";
import { buildPartyUpdatedEvent } from "./party-views";
import { PARTY_REFUSALS } from "./party-refusals";

/** How long after players move the parties' views are brought up to date. */
export const PARTY_REFRESH_DELAY_MS = 250 as const satisfies number;

/** What the controller asks the WorldManager. */
export type TPartyWorlds = Pick<
  WorldManager,
  | "getSocketPlayer"
  | "findConnectedPlayer"
  | "getConnectedPlayer"
  | "getPlayerGameMode"
  | "setPlayerParty"
>;

export interface IPartyControllerOpts {
  server: IGameServer;
  worlds: TPartyWorlds;
  logger: ILogger;
  /** Unset: Date.now. */
  now?: () => number;
  /** Unset: crypto.randomUUID. */
  newPartyId?: () => string;
  /** Unset: {@link PARTY_REFRESH_DELAY_MS}. */
  refresh_delay_ms?: number;
}

export type TPartyCommandAnswer = { ok: true } | { ok: false; reason: string };

export class PartyController {
  private readonly opts: IPartyControllerOpts;
  private readonly book: PartyBook;
  // What each player was last sent, so an unchanged view is not resent
  private readonly lastSent: Map<string, string> = new Map();
  private deadlineTimer: ReturnType<typeof setTimeout> | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private disposed: boolean = false;

  public constructor(opts: IPartyControllerOpts) {
    this.opts = opts;
    this.book = new PartyBook({
      now: opts.now ?? Date.now,
      newPartyId: opts.newPartyId ?? ((): string => crypto.randomUUID()),
    });
  }

  /** The party a player is in, for the worlds they join. */
  public getPartyId(uid: string): string | null {
    return this.book.getPartyOf(uid)?.party_id ?? null;
  }

  /** `uid`, playing through `socket_id`, invites the player named `to`. */
  public invite(
    uid: string,
    socket_id: string,
    to: string,
  ): { ok: true; to: PartyPlayer } | { ok: false; reason: string } {
    const from = this.opts.worlds.getSocketPlayer(socket_id);
    if (!from || from.uid !== uid) {
      return { ok: false, reason: PARTY_REFUSALS.not_in_world };
    }
    const target = this.opts.worlds.findConnectedPlayer(to);
    if (!target) {
      return { ok: false, reason: PARTY_REFUSALS.no_such_player(to) };
    }
    const invited: PartyPlayer = { uid: target.uid, character_name: target.character_name };
    const result = this.book.invite({ uid, character_name: from.character_name }, invited);
    if (!result.ok) {
      return result;
    }
    this.opts.logger.log(`[party] <${from.character_name}> invited <${invited.character_name}>.`);
    this.apply(result.changes);
    return { ok: true, to: invited };
  }

  public answer(uid: string, party_id: string, accept: boolean): TPartyCommandAnswer {
    const invite = this.book.listInvitesTo(uid).find(({ party }) => party.party_id === party_id);
    const character_name: string | undefined =
      this.opts.worlds.getConnectedPlayer(uid)?.character_name ?? invite?.invite.character_name;
    if (!invite || character_name === undefined) {
      return { ok: false, reason: PARTY_REFUSALS.no_invite };
    }
    return this.settle(this.book.answer({ uid, character_name }, party_id, accept));
  }

  public leave(uid: string): TPartyCommandAnswer {
    return this.settle(this.book.leave(uid));
  }

  public remove(uid: string, member_uid: string): TPartyCommandAnswer {
    return this.settle(this.book.remove(uid, member_uid));
  }

  public promote(uid: string, member_uid: string): TPartyCommandAnswer {
    return this.settle(this.book.promote(uid, member_uid));
  }

  /** A message on the party's channel, to every connection of every member. */
  public say(uid: string, socket_id: string, message: string): TPartyCommandAnswer {
    const party = this.book.getPartyOf(uid);
    const member = party?.members.find((entry) => entry.uid === uid);
    if (!party || !member) {
      return { ok: false, reason: PARTY_REFUSALS.not_in_party };
    }
    const character_name: string =
      this.opts.worlds.getSocketPlayer(socket_id)?.character_name ?? member.character_name;
    this.opts.logger.log(`[party] <${character_name}> to their party of ${party.members.length}.`);
    const event = {
      type: "partyMessage" as const,
      server_timestamp: this.now(),
      party_id: party.party_id,
      from: { uid, character_name },
      message,
    };
    this.forEachSocketOf(new Set(party.members.map((entry) => entry.uid)), (socket) => {
      socket.emit("partyMessage", event);
    });
    return { ok: true };
  }

  /** Send one connection where its player stands (a `queryParty`). */
  public sendStateTo(socket: IGameServerSocket, uid: string): void {
    socket.emit("partyUpdated", this.viewFor(uid));
  }

  /** A connection of `uid` opened: an away member is back. */
  public onSocketConnected(uid: string): void {
    const changes = this.book.markBack(uid);
    if (changes) {
      this.apply(changes);
    }
  }

  /** A connection of `uid` closed: with none left, they are away. */
  public onSocketDisconnected(uid: string, socket_id: string): void {
    let connected = false;
    this.forEachSocketOf(new Set([uid]), (socket) => {
      connected ||= socket.id !== socket_id;
    });
    const changes = connected ? null : this.book.markAway(uid);
    if (changes) {
      this.apply(changes);
    }
  }

  /** Who plays where changed: names and worlds in the views catch up shortly. */
  public onPlayersChanged(): void {
    if (this.disposed || this.refreshTimer !== null) {
      return;
    }
    this.refreshTimer = setTimeout((): void => {
      this.refreshTimer = null;
      this.refresh();
    }, this.opts.refresh_delay_ms ?? PARTY_REFRESH_DELAY_MS);
  }

  /** Send nothing more: the server is going down. */
  public dispose(): void {
    this.disposed = true;
    for (const timer of [this.deadlineTimer, this.refreshTimer]) {
      if (timer !== null) {
        clearTimeout(timer);
      }
    }
    this.deadlineTimer = null;
    this.refreshTimer = null;
  }

  private now(): number {
    return (this.opts.now ?? Date.now)();
  }

  private settle(result: TPartyBookResult): TPartyCommandAnswer {
    if (!result.ok) {
      return result;
    }
    this.apply(result.changes);
    return { ok: true };
  }

  /** Tell the worlds, the chat and the views what a change did. */
  private apply(changes: IPartyBookChanges): void {
    if (this.disposed) {
      return;
    }
    for (const [uid, party_id] of changes.memberships) {
      this.opts.worlds.setPlayerParty(uid, party_id);
    }
    const server_timestamp: number = this.now();
    for (const { to, notice } of changes.notices) {
      this.forEachSocketOf(new Set(to), (socket) => {
        socket.emit("partyNotice", { type: "partyNotice", server_timestamp, notice });
      });
    }
    for (const uid of changes.touched) {
      this.sendView(uid);
    }
    this.scheduleDeadline();
  }

  private worldOf = (uid: string): string | null => {
    const playing = this.opts.worlds.getConnectedPlayer(uid);
    if (!playing || !getGameModeDefinition(this.opts.worlds.getPlayerGameMode(uid)).visible) {
      return null;
    }
    return playing.world_id;
  };

  private viewFor(uid: string): AnnouncePartyUpdatedEvent {
    return buildPartyUpdatedEvent(this.book, uid, this.worldOf);
  }

  /** Send a player their view if it changed since the last one they were sent. */
  private sendView(uid: string): void {
    const view: AnnouncePartyUpdatedEvent = this.viewFor(uid);
    const key: string = JSON.stringify(view);
    const last: string | undefined = this.lastSent.get(uid);
    const empty: boolean = view.party === null && view.invites.length === 0;
    if (last === key || (last === undefined && empty)) {
      return;
    }
    this.forEachSocketOf(new Set([uid]), (socket) => {
      socket.emit("partyUpdated", view);
    });
    if (empty) {
      this.lastSent.delete(uid);
    } else {
      this.lastSent.set(uid, key);
    }
  }

  /** Bring every party's names and worlds up to date. */
  private refresh(): void {
    const concerned: Set<string> = new Set();
    for (const party of this.book.listParties()) {
      for (const named of [...party.members, ...party.invites]) {
        concerned.add(named.uid);
      }
    }
    for (const uid of [...concerned]) {
      const playing = this.opts.worlds.getConnectedPlayer(uid);
      const renamed = playing ? this.book.rename(uid, playing.character_name) : null;
      for (const touched of renamed?.touched ?? []) {
        concerned.add(touched);
      }
    }
    for (const uid of concerned) {
      this.sendView(uid);
    }
  }

  private scheduleDeadline(): void {
    if (this.deadlineTimer !== null) {
      clearTimeout(this.deadlineTimer);
      this.deadlineTimer = null;
    }
    const deadline: number | null = this.book.nextDeadline();
    if (deadline === null || this.disposed) {
      return;
    }
    this.deadlineTimer = setTimeout((): void => {
      this.deadlineTimer = null;
      this.apply(this.book.expire());
    }, Math.max(0, deadline - this.now()) + 5);
  }

  private forEachSocketOf(uids: ReadonlySet<string>, send: (socket: IGameServerSocket) => void): void {
    for (const connected of this.opts.server.of("/").sockets.values()) {
      const uid: string | undefined = connected.data.uid;
      if (uid && uids.has(uid)) {
        send(connected);
      }
    }
  }
}

export default PartyController;
