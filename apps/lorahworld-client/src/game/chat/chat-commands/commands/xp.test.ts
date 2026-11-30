import { describe, expect, test } from "bun:test";
import type GameServerConnection from "@/lib/GameServerConnection";
import type {
  GrantSkillExperienceRequest,
  GrantSkillExperienceResponse,
} from "@lorahworld/common/SocketEvents";
import { runChatCommand, type IChatCommandContext } from "../../chat-commands";

const flush = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

const target = {
  uid: crypto.randomUUID(),
  character_name: "Bob the Builder",
  world: "lorahworld",
};

function xpContext(response: GrantSkillExperienceResponse): IChatCommandContext & {
  requests: GrantSkillExperienceRequest[];
  systemMessages: string[];
} {
  const requests: GrantSkillExperienceRequest[] = [];
  const systemMessages: string[] = [];
  const connection: Partial<GameServerConnection> = {
    grantSkillExperience: (
      request: GrantSkillExperienceRequest,
    ): Promise<GrantSkillExperienceResponse> => {
      requests.push(request);
      return Promise.resolve(response);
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

describe("/xp", () => {
  test("grants experience to your own tree and reports the level", async () => {
    const context = xpContext({
      ok: true,
      target,
      tree_id: "archery",
      experience: 150,
      level: 3,
    });
    runChatCommand("/xp Archery 150", context);
    await flush();
    expect(context.requests).toEqual([{ tree_id: "archery", amount: 150 }]);
    expect(context.systemMessages).toEqual([
      "Granted you 150 Archery experience — now level 3 (150 experience).",
    ]);
  });

  test("names the player it trained", async () => {
    const context = xpContext({
      ok: true,
      target,
      tree_id: "archery",
      experience: 40,
      level: 1,
    });
    runChatCommand("/xp archery 40 bob the builder", context);
    await flush();
    expect(context.requests).toEqual([
      { tree_id: "archery", amount: 40, target: "bob the builder" },
    ]);
    expect(context.systemMessages[0]).toStartWith(
      "Granted Bob the Builder 40 Archery experience",
    );
  });

  test("checks the tree and amount without asking the server", async () => {
    const context = xpContext({ ok: false, reason: "unused" });
    runChatCommand("/xp", context);
    runChatCommand("/xp swordplay 10", context);
    runChatCommand("/xp archery lots", context);
    runChatCommand("/xp archery 0", context);
    await flush();
    expect(context.requests).toHaveLength(0);
    expect(context.systemMessages[0]).toBe("Usage: /xp <tree> <amount> [player]");
    expect(context.systemMessages[1]).toBe(
      "Unknown skill tree 'swordplay'. Trees: archery, swordsmanship, axemanship, fire_magic, water_magic, wind_magic, earth_magic, life_magic, arcane_magic, frost_magic, enchantment, stamina, botany, alchemy, fishing",
    );
    expect(context.systemMessages[2]).toStartWith("The amount must be");
    expect(context.systemMessages[3]).toStartWith("The amount must be");
  });

  test("relays a refusal", async () => {
    const context = xpContext({
      ok: false,
      reason: "Only admins can grant skill experience.",
    });
    runChatCommand("/xp archery 10", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Could not grant the experience: Only admins can grant skill experience.",
    ]);
  });
});
