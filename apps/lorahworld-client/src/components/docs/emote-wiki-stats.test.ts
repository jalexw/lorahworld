import { describe, expect, test } from "bun:test";
import { emoteIds, getEmoteDefinition } from "@lorahworld/common/Emotes";
import { buildEmoteWikiStats, emoteWikiAnchorId, listEmoteWikiEntries } from "./emote-wiki-stats";

describe("the Social page's emote entries", () => {
  test("list every emote, anchored apart", () => {
    expect(listEmoteWikiEntries().map((emote) => emote.id)).toEqual([...emoteIds]);
    const anchors = emoteIds.map(emoteWikiAnchorId);
    expect(new Set(anchors).size).toBe(anchors.length);
    expect(emoteWikiAnchorId("wave")).toBe("emote-wave");
  });

  test("say how to call it, how it plays and what onlookers read", () => {
    const wave = buildEmoteWikiStats(getEmoteDefinition("wave"));
    const byLabel = Object.fromEntries(wave.map((stat) => [stat.label, stat]));
    expect(byLabel.Command?.value).toBe("/wave");
    expect(byLabel.Command?.hint).toContain("1 in the emote menu");
    expect(byLabel.Plays?.value).toBe("Once through");
    expect(String(byLabel["On the move"]?.value)).toStartWith("Yes");
    expect(byLabel["In the chat"]?.value).toBe("* <you> waves.");
    expect(byLabel["Also called"]?.value).toBe("/emote hello, /emote hi, /emote bye");

    const sit = Object.fromEntries(
      buildEmoteWikiStats(getEmoteDefinition("sit")).map((stat) => [stat.label, stat]),
    );
    expect(sit.Plays?.value).toBe("Over and over, until you move off");
    expect(String(sit["On the move"]?.value)).toStartWith("No");
  });
});
