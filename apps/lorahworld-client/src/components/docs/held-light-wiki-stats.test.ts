import { describe, expect, test } from "bun:test";
import { getItemTypeDefinition, TORCH_LIGHT } from "@lorahworld/common/Inventory";
import { buildItemWikiStats, describeItemUseAction } from "./item-wiki-stats";
import { buildHeldLightWikiStats } from "./held-light-wiki-stats";

describe("the wiki's light sources", () => {
  const torch = getItemTypeDefinition("torch");

  test("a torch is badged a light source, an item that does nothing is not", () => {
    expect(describeItemUseAction(torch.use_action, torch.held_light)).toBe("Light source");
    expect(describeItemUseAction(undefined)).toBe("No use action");
  });

  test("quotes how far the torch's light reaches from the registry", () => {
    const stats = buildHeldLightWikiStats(torch);
    expect(stats.find((stat) => stat.label === "Light")?.value).toContain(String(TORCH_LIGHT.radius));
    expect(buildHeldLightWikiStats(getItemTypeDefinition("tree_stick"))).toEqual([]);
  });

  test("the torch's entry says where it is found", () => {
    const labels = buildItemWikiStats(torch).map((stat) => stat.label);
    expect(labels).toContain("Light");
    expect(labels).toContain("Carried by");
    expect(labels).toContain("Found in");
  });
});
