import { describe, expect, test } from "bun:test";
import {
  STATUS_EFFECTS,
  absorbWithBarrier,
  applyStatusEffect,
  formatStatusEffectMagnitude,
  getMobMovementMultiplier,
  getOutgoingDamageMultiplier,
  getManaRegenMultiplier,
  getStatusDamageTakenMultiplier,
  getStatusEffectMagnitude,
  getStatusEffectSecondsLeft,
  hasStatusEffect,
  isConcealed,
  isMobBound,
  listStatusEffectDefinitions,
  listStatusEffectsFor,
  MIN_STATUS_DAMAGE_TAKEN_MULTIPLIER,
  pruneExpiredStatusEffects,
  removeStatusEffect,
  statusEffectIds,
  statusEffectListSchema,
  type StatusEffectInstance,
} from "./index";
import { listSpellDefinitions } from "@/Combat/Spell";
import { listPotionDefinitions } from "@/Potions/potion-registry";

describe("the status effect registry", () => {
  test("every effect is keyed by its own id, with an icon and a sane magnitude", () => {
    for (const effect_id of statusEffectIds) {
      const definition = STATUS_EFFECTS[effect_id];
      expect(definition.effect_id).toBe(effect_id);
      expect(definition.icon_path).toBe(`/effects/${effect_id}.png`);
      expect(definition.description.length).toBeGreaterThan(0);
      if (definition.magnitude) {
        expect(definition.magnitude.default).toBeGreaterThan(0);
        expect(formatStatusEffectMagnitude(effect_id, definition.magnitude.default)).not.toBeNull();
      } else {
        expect(formatStatusEffectMagnitude(effect_id, 1)).toBeNull();
      }
    }
    expect(listStatusEffectDefinitions()).toHaveLength(statusEffectIds.length);
  });

  test("buffs are for players, debuffs for mobs, and every effect is laid by some spell or potion", () => {
    expect(listStatusEffectsFor("mob").map((effect) => effect.effect_id).sort()).toEqual(
      ["bound", "burning", "chilled"],
    );
    const laid = new Set<string>();
    for (const spell of listSpellDefinitions()) {
      const { effect } = spell;
      const grants =
        effect.kind === "self_buff" || effect.kind === "aura_buff"
          ? effect.effects
          : effect.kind === "area_strike"
            ? (effect.effects ?? [])
            : effect.kind === "projectile" && effect.impact.kind !== "heal"
              ? (effect.impact.effects ?? [])
              : [];
      for (const grant of grants) {
        laid.add(grant.effect_id);
      }
    }
    for (const potion of listPotionDefinitions()) {
      for (const grant of potion.effects) {
        laid.add(grant.effect_id);
      }
    }
    expect([...laid].sort()).toEqual([...statusEffectIds].sort());
  });

  test("magnitudes read as bonuses, reductions, points or rates", () => {
    expect(formatStatusEffectMagnitude("haste", 0.35)).toBe("+35%");
    expect(formatStatusEffectMagnitude("chilled", 0.45)).toBe("-45%");
    expect(formatStatusEffectMagnitude("barrier", 40)).toBe("40");
    expect(formatStatusEffectMagnitude("burning", 6)).toBe("6/s");
  });
});

describe("an entity's status effects", () => {
  const haste = (expires_tick: number, magnitude?: number): StatusEffectInstance => ({
    effect_id: "haste",
    expires_tick,
    ...(magnitude !== undefined ? { magnitude } : {}),
  });

  test("laying an effect on adds it; laying it again refreshes it — the later expiry, the stronger magnitude", () => {
    let list = applyStatusEffect(undefined, haste(100, 0.2));
    expect(list).toEqual([haste(100, 0.2)]);
    list = applyStatusEffect(list, haste(80, 0.5));
    expect(list).toEqual([haste(100, 0.5)]);
    list = applyStatusEffect(list, { effect_id: "lumen", expires_tick: 50 });
    expect(list).toHaveLength(2);
    expect(statusEffectListSchema.safeParse(list).success).toBe(true);
  });

  test("an effect is read with its own magnitude, else the effect's default, else nothing", () => {
    const list = [haste(100, 0.5), { effect_id: "stoneskin", expires_tick: 100 } as const];
    expect(getStatusEffectMagnitude(list, "haste")).toBe(0.5);
    expect(getStatusEffectMagnitude(list, "stoneskin")).toBe(STATUS_EFFECTS.stoneskin.magnitude!.default);
    expect(getStatusEffectMagnitude(list, "clarity")).toBe(0);
    expect(hasStatusEffect(list, "haste")).toBe(true);
    expect(hasStatusEffect(undefined, "haste")).toBe(false);
  });

  test("worn-off effects are pruned at their expiry tick, and an empty list goes away", () => {
    const list = [haste(10), { effect_id: "lumen", expires_tick: 20 } as const];
    expect(pruneExpiredStatusEffects(list, 9)).toHaveLength(2);
    expect(pruneExpiredStatusEffects(list, 10)).toEqual([{ effect_id: "lumen", expires_tick: 20 }]);
    expect(pruneExpiredStatusEffects(list, 20)).toBeUndefined();
    expect(removeStatusEffect([haste(10)], "haste")).toBeUndefined();
    expect(getStatusEffectSecondsLeft(haste(60), 20, 40)).toBe(1);
  });

  test("a barrier soaks up hits until it breaks", () => {
    const list: StatusEffectInstance[] = [{ effect_id: "barrier", expires_tick: 100, magnitude: 30 }];
    const first = absorbWithBarrier(list, 20);
    expect(first).toMatchObject({ absorbed: 20, remaining: 0 });
    expect(getStatusEffectMagnitude(first.effects, "barrier")).toBe(10);
    const second = absorbWithBarrier(first.effects, 25);
    expect(second).toMatchObject({ absorbed: 10, remaining: 15 });
    expect(second.effects).toBeUndefined();
    expect(absorbWithBarrier(undefined, 12)).toMatchObject({ absorbed: 0, remaining: 12 });
  });

  test("the combat effects read off the list", () => {
    expect(getOutgoingDamageMultiplier([{ effect_id: "empowered", magnitude: 0.25 }])).toBe(1.25);
    expect(getStatusDamageTakenMultiplier([{ effect_id: "stoneskin", magnitude: 0.35 }])).toBeCloseTo(0.65, 9);
    expect(getStatusDamageTakenMultiplier([{ effect_id: "stoneskin", magnitude: 5 }])).toBe(
      MIN_STATUS_DAMAGE_TAKEN_MULTIPLIER,
    );
    expect(getManaRegenMultiplier([{ effect_id: "clarity", magnitude: 2 }])).toBe(3);
    expect(isConcealed([{ effect_id: "concealed" }])).toBe(true);
    expect(isMobBound([{ effect_id: "bound" }])).toBe(true);
    expect(getMobMovementMultiplier([{ effect_id: "bound" }, { effect_id: "chilled" }])).toBe(0);
    expect(getMobMovementMultiplier([{ effect_id: "chilled", magnitude: 0.45 }])).toBeCloseTo(0.55, 9);
    expect(getMobMovementMultiplier(undefined)).toBe(1);
  });
});
