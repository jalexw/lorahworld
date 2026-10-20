import { describe, expect, test } from "bun:test";
import {
  getStatusEffectDefinition,
  statusEffectIds,
} from "@lorahworld/common/StatusEffects";
import {
  STATUS_EFFECT_VISUALS,
  barrierShellStrength,
  getStatusEffectVisualLayers,
  parseStatusEffectVisualKey,
  statusEffectVisualKey,
} from "./status-effect-visuals";

describe("status effect visuals", () => {
  test("every status effect shows, with well-formed layers", () => {
    for (const effect_id of statusEffectIds) {
      const layers = getStatusEffectVisualLayers(effect_id);
      expect(layers.length, effect_id).toBeGreaterThan(0);
      for (const layer of layers) {
        expect(layer.color, effect_id).toMatch(/^#[0-9a-f]{6}$/);
        if (layer.kind === "motes") {
          expect(layer.count).toBeGreaterThan(0);
          expect(layer.count).toBeLessThanOrEqual(8);
          expect(layer.size).toBeGreaterThan(0);
          expect(layer.speed).toBeGreaterThan(0);
        }
        if (layer.kind === "body_glow") {
          // A glow is a tint, never a wall hiding the body
          expect(layer.opacity).toBeLessThanOrEqual(0.25);
        }
      }
    }
  });

  test("the effects named in the design show the way they should", () => {
    expect(STATUS_EFFECT_VISUALS.barrier[0]!.kind).toBe("barrier_shell");
    expect(STATUS_EFFECT_VISUALS.lumen[0]!.kind).toBe("light_mote");
    expect(STATUS_EFFECT_VISUALS.water_walking[0]!.kind).toBe("foot_ripples");
    expect(STATUS_EFFECT_VISUALS.bound[0]!.kind).toBe("binding_rings");
    expect(STATUS_EFFECT_VISUALS.burning[0]!.kind).toBe("flames");
    const haste = STATUS_EFFECT_VISUALS.haste[0]!;
    expect(haste.kind === "motes" && haste.motion).toBe("swirl_feet");
    const stoneskin = STATUS_EFFECT_VISUALS.stoneskin[0]!;
    expect(stoneskin.kind === "motes" && stoneskin.shape).toBe("stone");
    const feathers = STATUS_EFFECT_VISUALS.featherfall[0]!;
    expect(feathers.kind === "motes" && feathers.shape).toBe("feather");
    // Mob debuffs and player buffs both covered, by the registry's own targets
    expect(getStatusEffectDefinition("chilled").target).toBe("mob");
  });

  test("the key lists the drawn effects in registry order, once each, for wire entries or bare ids", () => {
    expect(statusEffectVisualKey(undefined)).toBe("");
    expect(statusEffectVisualKey([])).toBe("");
    expect(
      statusEffectVisualKey([
        { effect_id: "lumen" },
        { effect_id: "haste" },
        { effect_id: "lumen" },
      ]),
    ).toBe("haste,lumen");
    expect(statusEffectVisualKey(["burning", "bound"])).toBe("bound,burning");
    expect(parseStatusEffectVisualKey("haste,lumen")).toEqual(["haste", "lumen"]);
    expect(parseStatusEffectVisualKey("")).toEqual([]);
  });

  test("the same list is keyed once, and an equal re-sent list keys the same", () => {
    const list = [{ effect_id: "barrier" as const, magnitude: 40 }];
    expect(statusEffectVisualKey(list)).toBe("barrier");
    expect(statusEffectVisualKey(list)).toBe("barrier");
    const worn = [{ effect_id: "barrier" as const, magnitude: 12 }];
    expect(statusEffectVisualKey(worn)).toBe("barrier");
  });

  test("a barrier's bubble fades as it is worn down, but never out", () => {
    expect(barrierShellStrength(40, 40)).toBe(1);
    expect(barrierShellStrength(20, 40)).toBeCloseTo(0.65);
    expect(barrierShellStrength(0, 40)).toBeCloseTo(0.3);
    expect(barrierShellStrength(undefined, 40)).toBe(1);
    expect(barrierShellStrength(10, 0)).toBe(1);
  });
});
