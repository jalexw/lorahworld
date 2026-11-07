import { describe, expect, test } from "bun:test";
import { getNpcBody, getNpcTypeDefinition, type ServerNpcState } from "@lorahworld/common/Npcs";
import { pickAimedNpc, rayUprightCylinderDistance } from "./npc-aim";

const ELDER: ServerNpcState = { npc_id: "elder_maren", npc_type_id: "elder_maren", position: [4, 0, 0], facing_yaw: 0 };
const PIP: ServerNpcState = { npc_id: "pip", npc_type_id: "pip", position: [2.5, 0, 0], facing_yaw: 0 };

describe("rayUprightCylinderDistance", () => {
  test("meets the near side of a body the ray runs into", () => {
    expect(rayUprightCylinderDistance([0, 1, 0], [1, 0, 0], [5, 0, 0], 0.5, 2)).toBeCloseTo(4.5);
  });

  test("misses a body the ray passes beside, over or under, or one behind it", () => {
    expect(rayUprightCylinderDistance([0, 1, 0], [1, 0, 0], [5, 0, 1], 0.5, 2)).toBeNull();
    expect(rayUprightCylinderDistance([0, 2.5, 0], [1, 0, 0], [5, 0, 0], 0.5, 2)).toBeNull();
    expect(rayUprightCylinderDistance([0, 1, 0], [-1, 0, 0], [5, 0, 0], 0.5, 2)).toBeNull();
  });

  test("meets the top of a body the ray looks down on", () => {
    const down: [number, number, number] = [0, -1, 0];
    expect(rayUprightCylinderDistance([5, 4, 0], down, [5, 0, 0], 0.5, 2)).toBeCloseTo(2);
    const slant = Math.SQRT1_2;
    expect(rayUprightCylinderDistance([3, 4, 0], [slant, -slant, 0], [5, 0, 0], 0.5, 2)).not.toBeNull();
  });

  test("starts at 0 from inside", () => {
    expect(rayUprightCylinderDistance([5, 1, 0], [1, 0, 0], [5, 0, 0], 0.5, 2)).toBe(0);
  });
});

describe("pickAimedNpc", () => {
  const head = (npc: ServerNpcState): number => getNpcBody(getNpcTypeDefinition(npc.npc_type_id)).height * 0.5;

  test("picks the nearest body on the line", () => {
    const origin: [number, number, number] = [0, head(PIP), 0];
    expect(
      pickAimedNpc({ origin, direction: [1, 0, 0], player: [0, 0, 0], npcs: [ELDER, PIP], blocked_at: null })?.npc_id,
    ).toBe("pip");
  });

  test("leaves out anyone out of talking reach, or behind a block", () => {
    const origin: [number, number, number] = [0, head(ELDER), 0.0];
    const far: ServerNpcState = { ...ELDER, position: [9, 0, 0] };
    expect(pickAimedNpc({ origin, direction: [1, 0, 0], player: [0, 0, 0], npcs: [far], blocked_at: null })).toBeNull();
    expect(pickAimedNpc({ origin, direction: [1, 0, 0], player: [0, 0, 0], npcs: [ELDER], blocked_at: 2 })).toBeNull();
    expect(pickAimedNpc({ origin, direction: [1, 0, 0], player: [0, 0, 0], npcs: [ELDER], blocked_at: null })?.npc_id).toBe(
      "elder_maren",
    );
  });
});
