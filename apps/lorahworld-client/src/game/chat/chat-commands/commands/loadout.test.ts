import { describe, expect, test } from "bun:test";
import type GameServerConnection from "@/lib/GameServerConnection";
import type {
  GrantLoadoutRequest,
  GrantLoadoutResponse,
} from "@lorahworld/common/SocketEvents";
import { skillTreeIds } from "@lorahworld/common/SkillTrees";
import { runChatCommand, type IChatCommandContext } from "../../chat-commands";

const flush = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

const target = {
  uid: crypto.randomUUID(),
  character_name: "Bob the Builder",
  world: "lorahworld",
};

function loadoutContext(response: GrantLoadoutResponse | Error): IChatCommandContext & {
  requests: GrantLoadoutRequest[];
  systemMessages: string[];
} {
  const requests: GrantLoadoutRequest[] = [];
  const systemMessages: string[] = [];
  const connection: Partial<GameServerConnection> = {
    grantLoadout: (request: GrantLoadoutRequest): Promise<GrantLoadoutResponse> => {
      requests.push(request);
      return response instanceof Error
        ? Promise.reject(response)
        : Promise.resolve(response);
    },
  };
  return {
    connection: connection as GameServerConnection,
    uid: crypto.randomUUID(),
    isAdmin: true,
    addSystemMessage: (text: string): void => {
      systemMessages.push(text);
    },
    addCommandHelp: (): void => {},
    clearHistory: (): void => {},
    disconnect: (): void => {},
    requests,
    systemMessages,
  };
}

const STAFF_AND_SWORD = [
  { item_type_id: "fire_staff", inventory_slot: 0, abilities: [] },
  { item_type_id: "iron_sword", inventory_slot: 1, abilities: [] },
] as const;

describe("/loadout", () => {
  test("empowers you and reports the trees and weapons", async () => {
    const context = loadoutContext({
      ok: true,
      target,
      skill_trees: [...skillTreeIds],
      weapons: STAFF_AND_SWORD.map((weapon) => ({ ...weapon, abilities: [] })),
      not_given: [],
    });
    runChatCommand("/loadout", context);
    await flush();
    expect(context.requests).toEqual([{}]);
    expect(context.systemMessages).toEqual([
      `Full loadout for you: all ${skillTreeIds.length} skill trees maxed, every skill learned. Gave Fire Staff and Iron Sword, abilities bound (in the hotbar).`,
    ]);
  });

  test("names the player it empowered and where the weapons went", async () => {
    const context = loadoutContext({
      ok: true,
      target,
      skill_trees: ["archery"],
      weapons: [
        { item_type_id: "water_staff", inventory_slot: 9, abilities: [] },
        { item_type_id: "wind_staff", inventory_slot: 10, abilities: [] },
      ],
      not_given: ["earth_staff", "iron_sword"],
    });
    runChatCommand("/loadout bob the builder", context);
    await flush();
    expect(context.requests).toEqual([{ target: "bob the builder" }]);
    expect(context.systemMessages).toEqual([
      "Full loadout for Bob the Builder: all 1 skill trees maxed, every skill learned. Gave Water Staff and Wind Staff, abilities bound (1 in the hotbar, 1 in the backpack). No room for Earth Staff and Iron Sword: the inventory is full.",
    ]);
  });

  test("says when nothing fit", async () => {
    const context = loadoutContext({
      ok: true,
      target,
      skill_trees: [...skillTreeIds],
      weapons: [],
      not_given: ["fire_staff"],
    });
    runChatCommand("/loadout", context);
    await flush();
    expect(context.systemMessages[0]).toEndWith(
      "every skill learned. No room for Fire Staff: the inventory is full.",
    );
  });

  test("prints the server's refusal", async () => {
    const context = loadoutContext({
      ok: false,
      reason: "Only admins can hand out the loadout.",
    });
    runChatCommand("/loadout", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Could not hand out the loadout: Only admins can hand out the loadout.",
    ]);
  });

  test("prints a request that failed outright", async () => {
    const context = loadoutContext(new Error("No response from the server within 5000ms."));
    runChatCommand("/loadout", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Handing out the loadout failed: No response from the server within 5000ms.",
    ]);
  });
});
