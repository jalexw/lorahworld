import { describe, expect, test } from "bun:test";
import { getNpcTypeDefinition, listNpcTypes } from "@lorahworld/common/Npcs";
import { TUTORIAL_KIT, TUTORIAL_WORLD_NAME } from "@lorahworld/common/Tutorial";
import {
  buildNpcWikiStats,
  listNpcGiftLinks,
  listNpcOutfitLinks,
  listNpcTutorialSteps,
  npcWikiAnchorId,
} from "./npc-wiki-stats";

describe("the People page's entries", () => {
  test("anchor every NPC apart", () => {
    const anchors = listNpcTypes().map((npc) => npcWikiAnchorId(npc.npc_type_id));
    expect(new Set(anchors).size).toBe(anchors.length);
    expect(npcWikiAnchorId("elder_maren")).toBe("npc-elder-maren");
  });

  test("list what Brannoc gives — the kit, through the step his reply finishes", () => {
    const gifts = listNpcGiftLinks(getNpcTypeDefinition("captain_brannoc")).map((link) => link.href);
    for (const item of TUTORIAL_KIT) {
      expect(gifts).toContain(`/docs/items#item-${item.item_type_id}`);
    }
    expect(listNpcGiftLinks(getNpcTypeDefinition("beekeeper_tobin")).map((link) => link.label)).toEqual(["Honey"]);
    expect(listNpcGiftLinks(getNpcTypeDefinition("pip"))).toEqual([]);
  });

  test("list what they wear and hold, and the steps that lead to them", () => {
    const outfit = listNpcOutfitLinks(getNpcTypeDefinition("captain_brannoc")).map((link) => link.label);
    expect(outfit).toContain("Iron Cuirass");
    expect(outfit).toContain("Iron Sword");
    expect(listNpcTutorialSteps(getNpcTypeDefinition("seer_ilsa")).map((step) => step.step_id)).toEqual(["seer"]);
    expect(listNpcTutorialSteps(getNpcTypeDefinition("pip"))).toEqual([]);
  });

  test("say where they are found", () => {
    for (const npc of listNpcTypes()) {
      expect(buildNpcWikiStats(npc)[0]).toMatchObject({ label: "Found in", value: TUTORIAL_WORLD_NAME });
    }
  });
});
