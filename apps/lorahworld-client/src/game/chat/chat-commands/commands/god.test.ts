import { describe, expect, test } from "bun:test";
import type GameServerConnection from "@/lib/GameServerConnection";
import type {
  GrantGodModeRequest,
  GrantGodModeResponse,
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

function godContext(response: GrantGodModeResponse | Error): IChatCommandContext & {
  requests: GrantGodModeRequest[];
  systemMessages: string[];
} {
  const requests: GrantGodModeRequest[] = [];
  const systemMessages: string[] = [];
  const connection: Partial<GameServerConnection> = {
    grantGodMode: (request: GrantGodModeRequest): Promise<GrantGodModeResponse> => {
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

describe("/god", () => {
  test("empowers you and reports the trees and weapons", async () => {
    const context = godContext({
      ok: true,
      target,
      skill_trees: [...skillTreeIds],
      weapons: STAFF_AND_SWORD.map((weapon) => ({ ...weapon, abilities: [] })),
      not_given: [],
    });
    runChatCommand("/god", context);
    await flush();
    expect(context.requests).toEqual([{}]);
    expect(context.systemMessages).toEqual([
      `God mode for you: all ${skillTreeIds.length} skill trees maxed, every skill learned. Gave Fire Staff and Iron Sword, abilities bound (in the hotbar).`,
    ]);
  });

  test("names the player it empowered and where the weapons went", async () => {
    const context = godContext({
      ok: true,
      target,
      skill_trees: ["archery"],
      weapons: [
        { item_type_id: "water_staff", inventory_slot: 9, abilities: [] },
        { item_type_id: "wind_staff", inventory_slot: 10, abilities: [] },
      ],
      not_given: ["earth_staff", "iron_sword"],
    });
    runChatCommand("/god bob the builder", context);
    await flush();
    expect(context.requests).toEqual([{ target: "bob the builder" }]);
    expect(context.systemMessages).toEqual([
      "God mode for Bob the Builder: all 1 skill trees maxed, every skill learned. Gave Water Staff and Wind Staff, abilities bound (1 in the hotbar, 1 in the backpack). No room for Earth Staff and Iron Sword: the inventory is full.",
    ]);
  });

  test("says when nothing fit", async () => {
    const context = godContext({
      ok: true,
      target,
      skill_trees: [...skillTreeIds],
      weapons: [],
      not_given: ["fire_staff"],
    });
    runChatCommand("/god", context);
    await flush();
    expect(context.systemMessages[0]).toEndWith(
      "every skill learned. No room for Fire Staff: the inventory is full.",
    );
  });

  test("prints the server's refusal", async () => {
    const context = godContext({
      ok: false,
      reason: "Only admins can grant god mode.",
    });
    runChatCommand("/god", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Could not grant god mode: Only admins can grant god mode.",
    ]);
  });

  test("prints a request that failed outright", async () => {
    const context = godContext(new Error("No response from the server within 5000ms."));
    runChatCommand("/god", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Granting god mode failed: No response from the server within 5000ms.",
    ]);
  });
});
