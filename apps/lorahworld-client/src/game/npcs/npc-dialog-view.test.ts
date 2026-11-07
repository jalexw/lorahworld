import { describe, expect, test } from "bun:test";
import { getDialogNode, getNpcTypeDefinition } from "@lorahworld/common/Npcs";
import { describeNpcDialog, replyForKey } from "./npc-dialog-view";
import { describeNpcTarget } from "./npc-target-hint";
import { questNpcTypeId } from "./npc-quest-marker";

describe("describeNpcDialog", () => {
  test("says who speaks, what they say with the player's name, and numbers the replies offered", () => {
    const view = describeNpcDialog({ node_id: "greet", choices: [0, 2] }, "elder_maren", "Lorah")!;
    const node = getDialogNode(getNpcTypeDefinition("elder_maren").dialog, "greet")!;
    expect(view.speaker).toBe("Elder Maren");
    expect(view.title).toBe(getNpcTypeDefinition("elder_maren").title);
    expect(view.lines[0]).toContain("Welcome to Hollowmere, Lorah.");
    expect(view.lines.join(" ")).not.toContain("{name}");
    expect(view.replies).toEqual([
      { choice: 0, key: "1", text: node.choices[0]!.text, ends: false },
      { choice: 2, key: "2", text: node.choices[2]!.text, ends: false },
    ]);
    expect(replyForKey(view, "2")?.choice).toBe(2);
    expect(replyForKey(view, "3")).toBeNull();
  });

  test("marks a reply that ends the talk, and shows nothing for a node that is not there", () => {
    const view = describeNpcDialog({ node_id: "to_elder", choices: [0] }, "wren", null)!;
    expect(view.replies[0]!.ends).toBe(true);
    expect(describeNpcDialog({ node_id: "nowhere", choices: [] }, "wren", null)).toBeNull();
  });
});

describe("the crosshair's hint on an NPC", () => {
  test("names them, and says how to talk for the way the player plays", () => {
    expect(describeNpcTarget("captain_brannoc", false)).toEqual({ title: "Captain Brannoc", action: "Right click to talk" });
    expect(describeNpcTarget("captain_brannoc", true).action).toBe("Tap Use to talk");
  });
});

describe("questNpcTypeId", () => {
  test("is whoever the player's talk step waits on, and nobody otherwise", () => {
    expect(questNpcTypeId({ step_id: "wake" })).toBe("wren");
    expect(questNpcTypeId({ step_id: "seer" })).toBe("seer_ilsa");
    expect(questNpcTypeId({ step_id: "fight" })).toBeNull();
    expect(questNpcTypeId(null)).toBeNull();
  });
});
