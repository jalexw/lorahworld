// Mounts every spell visual, every status effect layer, every projectile
// model and the spell particles in a real R3F root (with a stand-in
// renderer, as bun tests have no WebGL) and runs its frame callbacks for a
// while: each one must mount, animate and unmount without throwing, the
// spell visuals must play out and ask to be cleared, the glowing ones must
// ask the point light pool for a light rather than mounting one of their
// own, and the particles shed by an impact and a spell visual must be drawn.

import { expect, test } from "bun:test";
import { createElement, type ReactElement } from "react";
import { act, advance, createRoot, useFrame, useThree } from "@react-three/fiber";
import { projectileTypeIds, type SpellId } from "@lorahworld/common/Combat";
import { statusEffectIds } from "@lorahworld/common/StatusEffects";
import { getProjectileModel } from "@/game/world/projectiles/projectile-models";
import { ProjectilePreviewContext } from "@/game/world/projectiles/useProjectile";
import type { ProjectilesStoreItem } from "@/stores/useProjectilesStore";
import type { SpellVisualEffect } from "@/stores/useSpellEffectsStore";
import { PointLightPoolContext, createPointLightRegistry } from "@/game/world/lights/point-light-registry";
import { SPELL_VISUAL_COMPONENTS } from "./spells/spell-visual-components";
import { getSpellVisualStyleAs, spellVisualKinds, type SpellVisualKind } from "./spells/spell-effect-visuals";
import StatusEffectVisuals from "./status/StatusEffectVisuals";
import SpellParticles from "./particles/SpellParticles";
import useCombatEffectsStore from "@/stores/useCombatEffectsStore";
import useSpellEffectsStore from "@/stores/useSpellEffectsStore";
import type { Points, Scene as ThreeScene } from "three";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Every method a no-op, every flag off: enough renderer for R3F to run frames. */
function createStandInRenderer(): unknown {
  const noop = (): void => {};
  const renderer: Record<string | symbol, unknown> = {
    domElement: { style: {}, addEventListener: noop, removeEventListener: noop, width: 64, height: 64 },
    xr: { enabled: false, isPresenting: false, addEventListener: noop, removeEventListener: noop, setAnimationLoop: noop },
    shadowMap: { enabled: false },
    info: { render: {}, memory: {}, programs: [] },
    capabilities: {},
    getPixelRatio: () => 1,
    getSize: (target: unknown) => target,
  };
  return new Proxy(renderer, {
    get: (target, key) => (key in target ? target[key] : noop),
    set: (target, key, value) => {
      target[key] = value;
      return true;
    },
  });
}

const SPELL_FOR_KIND: Record<SpellVisualKind, SpellId> = {
  sparkle: "haste",
  aura_ring: "clarity",
  lightning: "judradjim",
  flame_eruption: "hellfire",
  whirlpool: "maelstrom",
  tornado: "waldgose",
  shockwave: "earthquake",
  frost_ring: "frost_nova",
  snowfall: "blizzard",
  chain_bolt: "chain_lightning",
  blink: "blink",
  cone_blast: "dragons_breath",
  ground_crack: "fissure",
  ground_zone: "wildfire",
  sky_rift: "starfall",
  gravity_well: "gravity_well",
  root_burst: "entangling_roots",
};

/** The way a travelling spell went (a chain's leaps, a blink), from where it plays. */
function pathFrom(x: number): [number, number, number][] {
  return [
    [x, 1.4, 0],
    [x + 4, 1, 2],
    [x + 6, 1, -1],
  ];
}

/** How much of each spell visual is left to play when the test starts it. */
const PLAY_MS = 700;

test("every spell visual, status effect layer and projectile model mounts, animates and unmounts", async () => {
  const pool = createPointLightRegistry();
  const finished: string[] = [];
  let frames: number = 0;
  const now: number = performance.now();
  const effects: SpellVisualEffect[] = spellVisualKinds.map((kind, index) => ({
    effect_id: `effect-${kind}`,
    spell_id: SPELL_FOR_KIND[kind],
    kind,
    position: [index * 3, 0, 0],
    radius: 4,
    path: pathFrom(index * 3),
    started_at_ms: now - Math.max(0, getSpellVisualStyleAs(SPELL_FOR_KIND[kind], kind).duration_ms - PLAY_MS),
  }));

  let scene: ThreeScene | null = null;
  function FrameCounter(): null {
    scene = useThree((state) => state.scene);
    useFrame(() => {
      frames++;
    });
    return null;
  }

  function Scene(): ReactElement {
    return createElement(
      PointLightPoolContext.Provider,
      { value: pool },
      createElement(FrameCounter, { key: "frames" }),
      createElement(SpellParticles, { key: "particles" }),
      ...effects.map((effect) =>
        createElement(SPELL_VISUAL_COMPONENTS[effect.kind], {
          key: effect.effect_id,
          effect,
          style: getSpellVisualStyleAs(effect.spell_id, effect.kind),
          onFinished: (effect_id: string) => finished.push(effect_id),
        }),
      ),
      createElement(StatusEffectVisuals, {
        key: "status",
        visualKey: statusEffectIds.join(","),
        body: { height: 1.8, radius: 0.4 },
        effectsRef: { current: [{ effect_id: "barrier", magnitude: 20 }] },
      }),
      ...projectileTypeIds.map((projectile_type_id) => {
        const { Model } = getProjectileModel(projectile_type_id);
        const projectile: ProjectilesStoreItem = {
          projectile_id: `projectile-${projectile_type_id}`,
          projectile_type_id,
          owner: { kind: "mob", mob_id: "caster" },
          position: [0, 1, 0],
          velocity: [3, 1, 2],
          gravity: 2,
          server_tick: 0,
          server_timestamp: Date.now(),
        };
        return createElement(
          ProjectilePreviewContext.Provider,
          { key: projectile_type_id, value: projectile },
          createElement(Model, { projectile_id: projectile.projectile_id }),
        );
      }),
    );
  }

  const canvas = { style: {}, width: 64, height: 64, addEventListener() {}, removeEventListener() {} };
  const root = createRoot(canvas as unknown as HTMLCanvasElement);
  await root.configure({
    gl: createStandInRenderer() as never,
    frameloop: "never",
    size: { width: 64, height: 64, top: 0, left: 0 },
  });
  await act(async () => root.render(createElement(Scene)));
  // An impact and a spell visual starting shed particles
  await act(async () => {
    useCombatEffectsStore.getState().spawnEffect("fireball_impact", [0, 1, 0]);
    useSpellEffectsStore.getState().spawnSpellVisuals([
      { spell_id: "wildfire", kind: "ground_zone", position: [0, 0, 0], radius: 3.5 },
    ]);
  });
  for (let frame = 0; frame < 20; frame++) {
    await act(async () => advance(performance.now(), true));
    await new Promise((resolve) => setTimeout(resolve, 45));
  }

  expect(frames).toBeGreaterThanOrEqual(20);
  const particleLayers: Points[] = [];
  (scene as ThreeScene | null)?.traverse((object) => {
    if ((object as Points).isPoints) particleLayers.push(object as Points);
  });
  expect(particleLayers.some((points) => points.visible && points.geometry.drawRange.count > 0)).toBe(true);
  useCombatEffectsStore.setState({ effects: [] });
  useSpellEffectsStore.getState().clearSpellVisuals();
  expect([...finished].sort()).toEqual(effects.map((effect) => effect.effect_id).sort());
  // The glowing ones asked the pool for lights, each anchored in the scene
  expect(pool.sources.size).toBeGreaterThan(5);
  expect([...pool.sources.values()].every((source) => source.anchor !== null)).toBe(true);
  await act(async () => root.unmount());
  expect(pool.sources.size).toBe(0);
}, 20_000);
