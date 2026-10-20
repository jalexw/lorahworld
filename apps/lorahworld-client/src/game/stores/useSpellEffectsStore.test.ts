import { beforeEach, describe, expect, test } from "bun:test";
import useSpellEffectsStore, {
  MAX_SPELL_VISUALS,
  type TSpellVisualSpawn,
} from "./useSpellEffectsStore";

const SPARKLE: TSpellVisualSpawn = {
  spell_id: "haste",
  kind: "sparkle",
  position: [1, 2, 3],
  radius: 0,
};

describe("useSpellEffectsStore", () => {
  beforeEach(() => useSpellEffectsStore.getState().clearSpellVisuals());

  test("spawned visuals get their own ids and start time; cleared ones go", () => {
    useSpellEffectsStore.getState().spawnSpellVisuals([
      SPARKLE,
      { spell_id: "judradjim", kind: "lightning", position: [0, 0, 0], radius: 3 },
    ]);
    const [sparkle, bolt] = useSpellEffectsStore.getState().effects;
    expect(sparkle!.kind).toBe("sparkle");
    expect(bolt!.kind).toBe("lightning");
    expect(sparkle!.effect_id).not.toBe(bolt!.effect_id);
    expect(sparkle!.started_at_ms).toBeGreaterThan(0);
    useSpellEffectsStore.getState().clearSpellVisual(sparkle!.effect_id);
    expect(useSpellEffectsStore.getState().effects.map((effect) => effect.kind)).toEqual(["lightning"]);
  });

  test("clearing an unknown visual or spawning nothing leaves the list as it was", () => {
    useSpellEffectsStore.getState().spawnSpellVisuals([SPARKLE]);
    const before = useSpellEffectsStore.getState().effects;
    useSpellEffectsStore.getState().clearSpellVisual("nope");
    useSpellEffectsStore.getState().spawnSpellVisuals([]);
    expect(useSpellEffectsStore.getState().effects).toBe(before);
  });

  test("the oldest visuals give way past the cap", () => {
    for (let index = 0; index < MAX_SPELL_VISUALS + 5; index++) {
      useSpellEffectsStore.getState().spawnSpellVisuals([{ ...SPARKLE, radius: index }]);
    }
    const { effects } = useSpellEffectsStore.getState();
    expect(effects).toHaveLength(MAX_SPELL_VISUALS);
    expect(effects[0]!.radius).toBe(5);
  });
});
