import { describe, expect, test } from "bun:test";
import { projectileTypeIds } from "@lorahworld/common/Combat";
import { EFFECT_STYLES, getCombatEffectStyle } from "./combat-effect-styles";
import { PROJECTILE_MODELS } from "@/game/world/projectiles/projectile-models";

describe("combat effect styles", () => {
  test("every projectile type bursts into a styled impact of its own", () => {
    const impacts = new Set<string>();
    for (const projectile_type_id of projectileTypeIds) {
      const { impact_effect } = PROJECTILE_MODELS[projectile_type_id];
      expect(EFFECT_STYLES[impact_effect]).toBeDefined();
      impacts.add(impact_effect);
    }
    expect(impacts.size).toBe(projectileTypeIds.length);
  });

  test("every style grows, lasts and is colored", () => {
    for (const [kind, style] of Object.entries(EFFECT_STYLES)) {
      expect(style.radius, kind).toBeGreaterThan(0);
      expect(style.durationMs, kind).toBeGreaterThan(0);
      expect(style.durationMs, kind).toBeLessThanOrEqual(1000);
      expect(style.lightIntensity, kind).toBeGreaterThanOrEqual(0);
      expect(style.color, kind).toMatch(/^#[0-9a-f]{6}$/);
      expect(style.coreColor, kind).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(getCombatEffectStyle("zoltraak_impact").color).toBe("#b9a4ff");
  });
});
