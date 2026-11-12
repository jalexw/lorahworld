import { describe, expect, test } from "bun:test";
import {
  createHostileScan,
  FIGHT_EARSHOT,
  FIGHT_MEMORY_MS,
  resolveMusicThreat,
  scanHostileMobs,
  THREAT_CHARGED,
  THREAT_FIGHTING,
  THREAT_PROWLER,
  type IMusicMob,
} from "./combat-threat";
import { fightDistance, fightMemory, forgetFight, rememberFight } from "./fight-memory";

function mob(mob_type_id: IMusicMob["mob_type_id"], x: number, z: number, vx: number = 0, vz: number = 0): IMusicMob {
  return { mob_type_id, position: [x, 0, z], velocity: [vx, 0, vz] };
}

describe("the hostile scan", () => {
  test("counts monsters, not animals or the training dummies", () => {
    const scan = scanHostileMobs([mob("deer", 1, 0), mob("training_dummy", 2, 0), mob("slime", 9, 0)], 0, 0, createHostileScan());
    expect(scan.nearest).toBe(9);
    expect(scan.charging).toBe(false);
  });

  test("a monster inside its reach and closing is charging; one walking away is not", () => {
    expect(scanHostileMobs([mob("goblin", 8, 0, -3, 0)], 0, 0, createHostileScan()).charging).toBe(true);
    expect(scanHostileMobs([mob("goblin", 8, 0, 3, 0)], 0, 0, createHostileScan()).charging).toBe(false);
    expect(scanHostileMobs([mob("goblin", 80, 0, -3, 0)], 0, 0, createHostileScan()).charging).toBe(false);
  });

  test("no monsters about leaves nothing near", () => {
    expect(scanHostileMobs([], 0, 0, createHostileScan())).toEqual({ nearest: Infinity, charging: false });
  });
});

describe("the music's threat", () => {
  const quiet = { nearest: Infinity, charging: false };

  test("a fight nearby is full danger, for a while after the last blow", () => {
    expect(resolveMusicThreat({ now_ms: 5000, last_fight_at_ms: 4000, last_fight_distance: 3, hostiles: quiet })).toBe(THREAT_FIGHTING);
    expect(
      resolveMusicThreat({ now_ms: 4000 + FIGHT_MEMORY_MS + 1, last_fight_at_ms: 4000, last_fight_distance: 3, hostiles: quiet }),
    ).toBe(0);
    expect(
      resolveMusicThreat({ now_ms: 5000, last_fight_at_ms: 4000, last_fight_distance: FIGHT_EARSHOT + 1, hostiles: quiet }),
    ).toBe(0);
  });

  test("a charge, then a prowler, then nothing", () => {
    const base = { now_ms: 0, last_fight_at_ms: null, last_fight_distance: Infinity };
    expect(resolveMusicThreat({ ...base, hostiles: { nearest: 8, charging: true } })).toBe(THREAT_CHARGED);
    expect(resolveMusicThreat({ ...base, hostiles: { nearest: 8, charging: false } })).toBe(THREAT_PROWLER);
    expect(resolveMusicThreat({ ...base, hostiles: { nearest: 40, charging: false } })).toBe(0);
  });

  test("the fight memory keeps the last blow and where it fell", () => {
    rememberFight([3, 0, 4], 1234);
    expect(fightMemory.at_ms).toBe(1234);
    expect(fightDistance(0, 0, 0)).toBe(5);
    forgetFight();
    expect(fightMemory.at_ms).toBeNull();
  });
});
