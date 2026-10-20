import { describe, expect, test } from "bun:test";
import {
  SPELL_EFFECT_AUDIBLE_DISTANCE,
  isSpellEffectAudible,
  planSpellEffectVisuals,
  type TSpellEffectEventInfo,
} from "./spell-effect-plan";

const CASTER = "11111111-1111-4111-8111-111111111111";
const ALLY = "22222222-2222-4222-8222-222222222222";
const STRANGER = "33333333-3333-4333-8333-333333333333";

const POSITIONS: Record<string, [number, number, number]> = {
  [CASTER]: [0, 0, 0],
  [ALLY]: [3, 0, 1],
};
const lookup = (uid: string): [number, number, number] | null => POSITIONS[uid] ?? null;

function aura(spell_id: TSpellEffectEventInfo["spell_id"]): TSpellEffectEventInfo {
  return {
    spell_id,
    caster: { kind: "player", uid: CASTER },
    position: [0, 0, 0],
    radius: 8,
    targets: [
      { kind: "player", uid: CASTER },
      { kind: "player", uid: ALLY },
      { kind: "player", uid: STRANGER },
    ],
  };
}

describe("planning a spell effect's visuals", () => {
  test("a travelling spell carries the way it went on its own visual", () => {
    const path: [number, number, number][] = [
      [0, 1.4, 0],
      [5, 1, 0],
      [7, 1, 3],
    ];
    const plans = planSpellEffectVisuals(
      {
        spell_id: "chain_lightning",
        caster: { kind: "player", uid: CASTER },
        position: [7, 1, 3],
        radius: 0,
        targets: [],
        path,
      },
      lookup,
    );
    expect(plans).toEqual([
      { spell_id: "chain_lightning", kind: "chain_bolt", position: [7, 1, 3], radius: 0, path },
    ]);
    // A copy, not the event's own arrays
    expect(plans[0]!.path![0]).not.toBe(path[0]);
  });

  test("an aura rings out from the caster and sparkles on every ally it reached whose place is known", () => {
    const plans = planSpellEffectVisuals(aura("clarity"), lookup);
    expect(plans).toEqual([
      { spell_id: "clarity", kind: "aura_ring", position: [0, 0, 0], radius: 8 },
      { spell_id: "clarity", kind: "sparkle", position: [3, 0, 1], radius: 0 },
    ]);
  });

  test("a strike plays only its own visual at the struck point, whatever it hit", () => {
    const plans = planSpellEffectVisuals(
      {
        spell_id: "judradjim",
        caster: { kind: "player", uid: CASTER },
        position: [10, 2, -4],
        radius: 3,
        targets: [{ kind: "mob", mob_id: "mob-1" }],
      },
      lookup,
    );
    expect(plans).toEqual([
      { spell_id: "judradjim", kind: "lightning", position: [10, 2, -4], radius: 3 },
    ]);
  });

  test("a plan never shares the event's position array", () => {
    const event = aura("aegis");
    const [plan] = planSpellEffectVisuals(event, lookup);
    expect(plan!.position).not.toBe(event.position);
  });
});

describe("hearing a spell effect", () => {
  const strike: TSpellEffectEventInfo = {
    spell_id: "earthquake",
    caster: { kind: "player", uid: STRANGER },
    position: [0, 0, 0],
    radius: 6,
    targets: [],
  };

  test("your own spell, or one that reached you, is always heard", () => {
    expect(isSpellEffectAudible({ ...strike, caster: { kind: "player", uid: CASTER } }, CASTER, null)).toBe(true);
    expect(isSpellEffectAudible(aura("haste"), ALLY, [500, 0, 500])).toBe(true);
  });

  test("anyone else's carries only so far", () => {
    expect(isSpellEffectAudible(strike, CASTER, [SPELL_EFFECT_AUDIBLE_DISTANCE - 1, 0, 0])).toBe(true);
    expect(isSpellEffectAudible(strike, CASTER, [SPELL_EFFECT_AUDIBLE_DISTANCE + 1, 0, 0])).toBe(false);
    expect(isSpellEffectAudible(strike, CASTER, null)).toBe(false);
  });
});
