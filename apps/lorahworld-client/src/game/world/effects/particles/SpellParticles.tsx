"use client";

// SpellParticles.tsx
//
// Draws the spells' particles (`spell-particle-system.ts`): the trails of
// every projectile in flight and the flourish of one just loosed, the spray
// of every impact, heal glow and death poof as it plays, and the particles
// of every spell visual as it begins — streams included, a zone shedding
// flames for as long as it burns. Two `Points` layers drawn with the ambient
// life's point shader (`life/shared/`): glows added onto the scene, puffs
// blended over it — always mounted, so the shader warm-up compiles them,
// and hidden while nothing is shed. The stores are read by subscription and
// in the frame loop, never through React renders.

import { useEffect, useMemo, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import useCombatEffectsStore, { type CombatEffect } from "@/stores/useCombatEffectsStore";
import useProjectilesStore, { type ProjectilesStoreItem } from "@/stores/useProjectilesStore";
import useSpellEffectsStore, { type SpellVisualEffect } from "@/stores/useSpellEffectsStore";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { renderFireflyGlowSprite, renderSmokePuffSprite } from "@/game/world/textures/life-sprites";
import { commitLifePoints, writeLifePoint } from "@/game/world/life/shared/life-points-buffer";
import {
  createLifePointsLayer,
  disposeLifePointsLayer,
  type ILifePointsLayer,
} from "@/game/world/life/shared/life-points-layer";
import { updateLifePointScale } from "@/game/world/life/shared/life-points-material";
import {
  getSpellVisualStyle,
  getSpellVisualStyleAs,
} from "@/game/world/effects/spells/spell-effect-visuals";
import { createParticleSample, sampleParticle, type IParticlePool } from "./particle-pool";
import {
  createSpellParticleSystem,
  emitImpactParticles,
  emitSpellVisualParticles,
  stepSpellParticleSystem,
  updateProjectileTrails,
} from "./spell-particle-system";

/** Room for every glow and puff alive at once; past it the oldest are overwritten. */
export const SPELL_GLOW_PARTICLE_CAPACITY = 2400;
export const SPELL_SMOKE_PARTICLE_CAPACITY = 900;

const sample = createParticleSample();

/** Copy a pool into its layer's buffer and show it if anything is in it. */
function drawPool(pool: IParticlePool, layer: ILifePointsLayer, buffer_height: number): void {
  for (let i = 0; i < pool.count; i++) {
    sampleParticle(pool, i, sample);
    writeLifePoint(layer.buffer, i, sample.x, sample.y, sample.z, sample.r, sample.g, sample.b, sample.alpha, sample.size);
  }
  commitLifePoints(layer.buffer, pool.count);
  layer.points.visible = pool.count > 0;
  updateLifePointScale(layer.material, buffer_height);
}

/** Calls `onNew` once for every item of a store's list it has not seen before. */
function watchNew<T>(ids: Set<string>, items: readonly T[], idOf: (item: T) => string, onNew: (item: T) => void): void {
  const current = new Set<string>();
  for (const item of items) {
    const id: string = idOf(item);
    current.add(id);
    if (!ids.has(id)) onNew(item);
  }
  ids.clear();
  for (const id of current) ids.add(id);
}

export default function SpellParticles(): ReactElement {
  const layers = useMemo(
    () => ({
      glow: createLifePointsLayer(SPELL_GLOW_PARTICLE_CAPACITY, {
        sprite: renderFireflyGlowSprite(),
        additive: true,
        min_pixels: 1.5,
        max_pixels: 96,
      }),
      smoke: createLifePointsLayer(SPELL_SMOKE_PARTICLE_CAPACITY, {
        sprite: renderSmokePuffSprite(),
        additive: false,
        min_pixels: 2,
        max_pixels: 384,
      }),
    }),
    [],
  );
  const system = useMemo(
    () => createSpellParticleSystem({ glow: SPELL_GLOW_PARTICLE_CAPACITY, smoke: SPELL_SMOKE_PARTICLE_CAPACITY }),
    [],
  );
  useEffect(
    () => (): void => {
      disposeLifePointsLayer(layers.glow);
      disposeLifePointsLayer(layers.smoke);
    },
    [layers],
  );

  // New impacts and spell visuals shed their particles the moment they start
  useEffect(() => {
    const seenImpacts = new Set<string>(useCombatEffectsStore.getState().effects.map((effect) => effect.effect_id));
    const seenSpells = new Set<string>(useSpellEffectsStore.getState().effects.map((effect) => effect.effect_id));
    const stopImpacts = useCombatEffectsStore.subscribe((state) =>
      watchNew(seenImpacts, state.effects, (effect: CombatEffect) => effect.effect_id, (effect) =>
        emitImpactParticles(system, effect.kind, effect.position),
      ),
    );
    const stopSpells = useSpellEffectsStore.subscribe((state) =>
      watchNew(seenSpells, state.effects, (effect: SpellVisualEffect) => effect.effect_id, (effect) =>
        emitSpellVisualParticles(
          system,
          effect,
          getSpellVisualStyleAs(effect.spell_id, effect.kind),
          getSpellVisualStyle(effect.spell_id).kind,
        ),
      ),
    );
    return (): void => {
      stopImpacts();
      stopSpells();
    };
  }, [system]);

  const frame = useMemo(() => {
    const input = { delta: 0, buffer_height: 0 };
    const run = (): void => {
      const projectiles: readonly ProjectilesStoreItem[] = Object.values(useProjectilesStore.getState().projectiles);
      updateProjectileTrails(system, projectiles, Date.now(), input.delta);
      stepSpellParticleSystem(system, input.delta);
      drawPool(system.pools.glow, layers.glow, input.buffer_height);
      drawPool(system.pools.smoke, layers.smoke, input.buffer_height);
    };
    return { input, run };
  }, [layers, system]);

  useFrame(({ gl }, delta): void => {
    frame.input.delta = delta;
    frame.input.buffer_height = gl.domElement.height;
    measurePerf("effects.particles", frame.run);
  });

  return (
    <>
      <primitive object={layers.glow.points} />
      <primitive object={layers.smoke.points} />
    </>
  );
}
