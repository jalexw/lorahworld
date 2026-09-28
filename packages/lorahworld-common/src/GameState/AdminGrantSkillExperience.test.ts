import { describe, expect, it } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import { DefaultCharacterAppearance } from "@/player";
import { getExperienceForSkillLevel } from "@/SkillTrees";
import { isAdminPlayerCommand } from "./admin-player-commands";
import type { TAdminPlayerCommandResult } from "./admin-player-commands";

const UID = "11111111-1111-4111-8111-111111111111";
const STRANGER_UID = "22222222-2222-4222-8222-222222222222";
const REQUEST_ID = "req-xp";

function joined(): LorahworldServerGameStateBuilder {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: LorahworldServerGameStateBuilder.defaultGameState("example"),
    config: MockServerConfig,
    logger,
  });
  const join: WorldJoinRequest = {
    type: "join",
    uid: UID,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: UID,
      name: "archer",
      appearance: DefaultCharacterAppearance,
    },
  };
  builder.joinGame(join);
  builder.drainCombatLog();
  return builder;
}

function only(
  results: readonly TAdminPlayerCommandResult[],
): TAdminPlayerCommandResult {
  expect(results).toHaveLength(1);
  return results[0]!;
}

describe("applyGrantSkillExperience", () => {
  it("is an admin player command", () => {
    expect(
      isAdminPlayerCommand({
        type: "grantSkillExperience",
        request_id: REQUEST_ID,
        uid: UID,
        tree_id: "archery",
        amount: 10,
      }),
    ).toBeTrue();
  });

  it("adds experience to the tree and reports its level", () => {
    const builder = joined();
    builder.applyGrantSkillExperience({
      type: "grantSkillExperience",
      request_id: REQUEST_ID,
      uid: UID,
      tree_id: "archery",
      amount: getExperienceForSkillLevel(2),
    });
    expect(only(builder.drainAdminPlayerCommandResults())).toEqual({
      request_id: REQUEST_ID,
      ok: true,
      type: "grantSkillExperience",
      uid: UID,
      tree_id: "archery",
      experience: getExperienceForSkillLevel(2),
      level: 2,
    });
    expect(builder.exportState().player_skills[UID]?.archery?.experience).toBe(
      getExperienceForSkillLevel(2),
    );
    // The player is told, as for experience earned in play
    expect(builder.drainCombatLog()).toContainEqual({
      kind: "skillsUpdated",
      uid: UID,
    });
  });

  it("works before the player has spawned and adds to what they had", () => {
    const builder = joined();
    for (const amount of [5, 7]) {
      builder.applyGrantSkillExperience({
        type: "grantSkillExperience",
        request_id: REQUEST_ID,
        uid: UID,
        tree_id: "archery",
        amount,
      });
    }
    const [, second] = builder.drainAdminPlayerCommandResults();
    expect(second).toMatchObject({ ok: true, experience: 12, level: 0 });
  });

  it("refuses a player who is not in the world", () => {
    const builder = joined();
    builder.applyGrantSkillExperience({
      type: "grantSkillExperience",
      request_id: REQUEST_ID,
      uid: STRANGER_UID,
      tree_id: "archery",
      amount: 10,
    });
    expect(only(builder.drainAdminPlayerCommandResults())).toEqual({
      request_id: REQUEST_ID,
      ok: false,
      code: "not_in_world",
    });
    expect(builder.exportState().player_skills[STRANGER_UID]).toBeUndefined();
  });

  it("rejects a malformed command", () => {
    const builder = joined();
    expect(() =>
      builder.applyGrantSkillExperience({
        type: "grantSkillExperience",
        request_id: REQUEST_ID,
        uid: UID,
        tree_id: "archery",
        amount: -1,
      }),
    ).toThrow();
  });
});
