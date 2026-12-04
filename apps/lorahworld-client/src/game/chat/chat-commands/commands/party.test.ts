import { describe, expect, test } from "bun:test";
import type GameServerConnection from "@/lib/GameServerConnection";
import type { PartyInviteView, PartyView } from "@lorahworld/common/Parties";
import type { InviteToPartyResponse, PartyCommandResponse } from "@lorahworld/common/SocketEvents";
import type { IChatCommandContext } from "../../chat-commands";
import { createPartyChatCommand, type IPartyCommandSources } from "./party";
import invite from "./invite";
import p from "./p";

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const ME = "11111111-1111-4111-8111-111111111111";
const WREN = { uid: "22222222-2222-4222-8222-222222222222", character_name: "Sir Wren" };
const BRAM = { uid: "33333333-3333-4333-8333-333333333333", character_name: "Bram" };
const ILSA = { uid: "44444444-4444-4444-8444-444444444444", character_name: "Ilsa" };

const PARTY: PartyView = {
  party_id: "8a1d4f3e-2b6c-4d7e-9f80-1a2b3c4d5e6f",
  leader_uid: ME,
  members: [
    { uid: ME, character_name: "Lorah", world: "lorahworld", online: true },
    { ...WREN, world: "dungeon-old-crypt-1", online: true },
    { ...BRAM, online: false },
  ],
  invited: [ILSA],
};

const inviteFrom = (from: typeof WREN, party_id: string): PartyInviteView => ({
  party_id,
  from,
  member_count: 2,
});

type TCall = { event: string; request?: unknown };

function partyContext(answer: PartyCommandResponse | InviteToPartyResponse = { ok: true }): IChatCommandContext & {
  calls: TCall[];
  systemMessages: string[];
} {
  const calls: TCall[] = [];
  const systemMessages: string[] = [];
  const respond = (event: string) => (request?: unknown): Promise<never> => {
    calls.push(request === undefined || typeof request === "number" ? { event } : { event, request });
    return Promise.resolve(answer as never);
  };
  const connection: Partial<GameServerConnection> = {
    inviteToParty: respond("inviteToParty"),
    answerPartyInvite: respond("answerPartyInvite"),
    leaveParty: respond("leaveParty"),
    removeFromParty: respond("removeFromParty"),
    promotePartyLeader: respond("promotePartyLeader"),
    sendPartyMessage: respond("sendPartyMessage"),
  };
  return {
    connection: connection as GameServerConnection,
    uid: ME,
    isAdmin: false,
    addSystemMessage: (text: string): void => {
      systemMessages.push(text);
    },
    addCommandHelp: (): void => {},
    clearHistory: (): void => {},
    disconnect: (): void => {},
    calls,
    systemMessages,
  };
}

const sources = (overrides: Partial<IPartyCommandSources> = {}) => (): IPartyCommandSources => ({
  party: null,
  invites: [],
  world: "lorahworld",
  ...overrides,
});

describe("/party", () => {
  test("says when the player is in no party", () => {
    const context = partyContext();
    createPartyChatCommand(sources()).run([], context);
    expect(context.systemMessages).toEqual(["You're not in a party. /invite <player> forms one around you."]);
  });

  test("lists the party's members, its leader, the away, where each plays and whom it invited", () => {
    const context = partyContext();
    createPartyChatCommand(sources({ party: PARTY })).run([], context);
    expect(context.systemMessages).toEqual([
      "Your party (3/5): you (leader), Sir Wren (in a dungeon) and Bram (away).",
      "Invited: Ilsa.",
      "/p <message> talks to the party · /party leave leaves it.",
    ]);
  });

  test("lists the invitations waiting", () => {
    const context = partyContext();
    createPartyChatCommand(sources({ invites: [inviteFrom(WREN, PARTY.party_id)] })).run(["list"], context);
    expect(context.systemMessages.at(-1)).toBe(
      "Invitations from Sir Wren (a party of 2) — /party accept or /party decline.",
    );
  });

  test("invites a player by their name, spaces and all", async () => {
    const context = partyContext({ ok: true, to: WREN });
    createPartyChatCommand(sources()).run(["invite", "sir", "wren"], context);
    await flush();
    expect(context.calls).toEqual([{ event: "inviteToParty", request: { to: "sir wren" } }]);
    // The party's notice says it happened
    expect(context.systemMessages).toEqual([]);
  });

  test("prints the server's refusal", async () => {
    const context = partyContext({ ok: false, reason: "Bram is already in a party." });
    createPartyChatCommand(sources()).run(["invite", "Bram"], context);
    await flush();
    expect(context.systemMessages).toEqual(["Could not invite: Bram is already in a party."]);
  });

  test("accepts the only invitation, or the one from the player named", async () => {
    const only = partyContext();
    createPartyChatCommand(sources({ invites: [inviteFrom(WREN, PARTY.party_id)] })).run(["accept"], only);
    await flush();
    expect(only.calls).toEqual([
      { event: "answerPartyInvite", request: { party_id: PARTY.party_id, accept: true } },
    ]);

    const other = "9b2e5a4f-3c7d-4e8a-8f91-2b3c4d5e6f70";
    const both = sources({ invites: [inviteFrom(WREN, PARTY.party_id), inviteFrom(BRAM, other)] });
    const named = partyContext();
    createPartyChatCommand(both).run(["accept", "BRAM"], named);
    await flush();
    expect(named.calls).toEqual([{ event: "answerPartyInvite", request: { party_id: other, accept: true } }]);

    const unsaid = partyContext();
    createPartyChatCommand(both).run(["accept"], unsaid);
    expect(unsaid.calls).toEqual([]);
    expect(unsaid.systemMessages).toEqual([
      "You have invitations from Sir Wren and Bram — say whose: /party accept <player>.",
    ]);
  });

  test("declining says so, the party hearing it from the server", async () => {
    const context = partyContext();
    createPartyChatCommand(sources({ invites: [inviteFrom(WREN, PARTY.party_id)] })).run(["decline"], context);
    await flush();
    expect(context.calls).toEqual([
      { event: "answerPartyInvite", request: { party_id: PARTY.party_id, accept: false } },
    ]);
    expect(context.systemMessages).toEqual(["You declined Sir Wren's invitation."]);
  });

  test("answers nothing without an invitation", () => {
    const context = partyContext();
    createPartyChatCommand(sources()).run(["accept"], context);
    expect(context.calls).toEqual([]);
    expect(context.systemMessages).toEqual(["Nobody has invited you to a party."]);
  });

  test("the leader removes a member or hands on the lead, by name", async () => {
    const kick = partyContext();
    createPartyChatCommand(sources({ party: PARTY })).run(["kick", "sir", "WREN"], kick);
    const lead = partyContext();
    createPartyChatCommand(sources({ party: PARTY })).run(["leader", "bram"], lead);
    await flush();
    expect(kick.calls).toEqual([{ event: "removeFromParty", request: { uid: WREN.uid } }]);
    expect(lead.calls).toEqual([{ event: "promotePartyLeader", request: { uid: BRAM.uid } }]);
  });

  test("names nobody outside the party", () => {
    const context = partyContext();
    createPartyChatCommand(sources({ party: PARTY })).run(["kick", "Ilsa"], context);
    expect(context.calls).toEqual([]);
    expect(context.systemMessages).toEqual(["Nobody in your party is called Ilsa."]);
  });

  test("leaves", async () => {
    const context = partyContext({ ok: false, reason: "You're not in a party." });
    createPartyChatCommand(sources()).run(["leave"], context);
    await flush();
    expect(context.calls).toEqual([{ event: "leaveParty" }]);
    expect(context.systemMessages).toEqual(["Could not leave the party: You're not in a party."]);
  });

  test("an unknown subcommand prints what /party does", () => {
    const context = partyContext();
    createPartyChatCommand(sources()).run(["dance"], context);
    expect(context.calls).toEqual([]);
    expect(context.systemMessages[0]).toStartWith("/party — who is in your party");
  });
});

describe("/invite", () => {
  test("invites the player named", async () => {
    const context = partyContext({ ok: true, to: WREN });
    invite.run(["Sir", "Wren"], context);
    await flush();
    expect(context.calls).toEqual([{ event: "inviteToParty", request: { to: "Sir Wren" } }]);
  });

  test("needs a name", () => {
    const context = partyContext();
    invite.run([], context);
    expect(context.calls).toEqual([]);
    expect(context.systemMessages).toEqual(["Usage: /invite <player>"]);
  });
});

describe("/p", () => {
  test("talks to the party, printing nothing itself", async () => {
    const context = partyContext();
    p.run(["to", "the", "well!"], context);
    await flush();
    expect(context.calls).toEqual([{ event: "sendPartyMessage", request: { message: "to the well!" } }]);
    expect(context.systemMessages).toEqual([]);
  });

  test("prints the refusal outside a party, and needs a message", async () => {
    const outside = partyContext({ ok: false, reason: "You're not in a party." });
    p.run(["hello"], outside);
    await flush();
    expect(outside.systemMessages).toEqual(["Could not talk to the party: You're not in a party."]);
    const empty = partyContext();
    p.run([], empty);
    expect(empty.calls).toEqual([]);
    expect(empty.systemMessages).toEqual(["Usage: /p <message>"]);
  });
});
