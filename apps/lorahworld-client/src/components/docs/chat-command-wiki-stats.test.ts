import { describe, expect, test } from "bun:test";
import {
  CHAT_COMMANDS,
  type IChatCommandHelpEntry,
} from "@/game/chat/chat-commands";
import {
  buildChatCommandWikiStats,
  chatCommandWikiAnchorId,
  countChatCommandArguments,
  describeChatCommandArguments,
  formatChatCommandUsage,
  groupChatCommandsByAudience,
  listChatCommandWikiEntries,
} from "./chat-command-wiki-stats";

function entry(name: string): IChatCommandHelpEntry {
  const found = listChatCommandWikiEntries().find((e) => e.name === name);
  if (!found) {
    throw new Error(`No chat command '/${name}'!`);
  }
  return found;
}

describe("chat command wiki entries", () => {
  test("list every registered command once", () => {
    const names: string[] = listChatCommandWikiEntries().map((e) => e.name);
    expect([...names].sort()).toEqual(Object.keys(CHAT_COMMANDS).sort());
  });

  test("split into everyone and admins without losing any", () => {
    const entries = listChatCommandWikiEntries();
    const { everyone, admins } = groupChatCommandsByAudience(entries);
    expect(everyone.length + admins.length).toBe(entries.length);
    expect(everyone.every((e) => !e.adminOnly)).toBe(true);
    expect(admins.every((e) => e.adminOnly)).toBe(true);
    expect(everyone.map((e) => e.name)).toContain("help");
    expect(admins.map((e) => e.name)).toContain("announce");
  });

  test("anchor ids are stable per command", () => {
    expect(chatCommandWikiAnchorId("time")).toBe("chat-command-time");
  });

  test("format the full usage, as registered", () => {
    for (const [name, command] of Object.entries(CHAT_COMMANDS)) {
      expect(formatChatCommandUsage(entry(name))).toBe(command.usage);
    }
  });

  test("count required and optional arguments", () => {
    expect(countChatCommandArguments(entry("help"))).toEqual({
      required: 0,
      optional: 0,
    });
    expect(countChatCommandArguments(entry("item"))).toEqual({
      required: 1,
      optional: 2,
    });
    // The choices inside one <…> are one argument.
    expect(countChatCommandArguments(entry("time"))).toEqual({
      required: 1,
      optional: 1,
    });
  });

  test("describe the arguments in words", () => {
    expect(describeChatCommandArguments(entry("clear"))).toBe("None");
    expect(describeChatCommandArguments(entry("heal"))).toBe("1 optional");
    expect(describeChatCommandArguments(entry("announce"))).toBe("1 required");
    expect(describeChatCommandArguments(entry("item"))).toBe(
      "1 required, 2 optional",
    );
  });
});

describe("buildChatCommandWikiStats", () => {
  function statValue(
    stats: ReturnType<typeof buildChatCommandWikiStats>,
    label: string,
  ): unknown {
    return stats.find((stat) => stat.label === label)?.value;
  }

  test("says who can run it", () => {
    expect(
      statValue(buildChatCommandWikiStats(entry("announce")), "Who can run it"),
    ).toBe("Admins");
    expect(
      statValue(buildChatCommandWikiStats(entry("ping")), "Who can run it"),
    ).toBe("Everyone");
  });

  test("lists aliases only for commands that have them", () => {
    expect(
      statValue(buildChatCommandWikiStats(entry("exit")), "Also runs as"),
    ).toBe("/disconnect");
    expect(
      statValue(buildChatCommandWikiStats(entry("ping")), "Also runs as"),
    ).toBeUndefined();
  });

  test("reports a command without arguments as taking none", () => {
    expect(statValue(buildChatCommandWikiStats(entry("clear")), "Arguments")).toBe(
      "None",
    );
  });
});
