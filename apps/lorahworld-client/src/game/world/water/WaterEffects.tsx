"use client";

// WaterEffects.tsx
//
// Everything about the water that moves frame by frame, mounted once in
// the scene: the shared water material's clock and lighting, the splashes
// every body (the player, other players, mobs) makes plunging in or wading
// through (`splashes.ts`) — the spray they throw up (`splash-particles.ts`),
// the ripples they spread (`water-ripples.ts`) and, for the player's own,
// the sound — the rain ringing the water (`rain-rings.ts`) and splashing
// on the ground (`RainSplashes`), and whether the camera has gone under
// (the HUD tints the view then).

import { useMemo, useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
} from "three";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useControlledPlayerWorldId from "@/game/hooks/useControlledPlayerWorldId";
import usePlayerMovementsStore from "@/game/stores/usePlayerMovementsStore";
import useMobsStore from "@/game/stores/useMobsStore";
import useUnderwaterStore from "@/game/stores/useUnderwaterStore";
import useLocalPlayerSwimStore from "@/game/stores/useLocalPlayerSwimStore";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import type { SoundEffectId } from "@/game/audio/sound-effects";
import { terrainWaterSampler } from "../terrain/terrain-only-sampler";
import { sceneLighting } from "../atmosphere/scene-lighting";
import { atmosphereFrame } from "../atmosphere/atmosphere-frame-instance";
import { getWaterMaterial } from "./water-material";
import { WATER_FOAM_COLOR } from "./water-shader";
import {
  createSplashTracker,
  trackSplashes,
  type ISplashBody,
  type SplashKind,
} from "./splashes";
import {
  MAX_SPLASH_DROPLETS,
  spawnSplashDroplets,
  stepSplashDroplets,
  type ISplashDroplet,
} from "./splash-particles";
import {
  createWaterRippleBuffer,
  pushWaterRipple,
  writeWaterRippleUniform,
} from "./water-ripples";
import { rainRingDensity } from "./rain-rings";
import RainSplashes from "./RainSplashes";
import { drainWaterSplashRequests } from "./water-splash-requests";

/** The longest frame the effects step through in one go (a hitch does not fling the spray). */
const MAX_EFFECTS_STEP_SECONDS = 0.1 as const satisfies number;

const _matrix = new Matrix4();

/** How strongly each kind of splash rings the water. */
const SPLASH_RIPPLE_STRENGTH: Readonly<Record<SplashKind, number>> = {
  plunge: 1,
  wade: 0.55,
  stroke: 0.65,
};

/** The sound the player's own splashes make. */
const SPLASH_SOUNDS: Readonly<Record<SplashKind, SoundEffectId>> = {
  plunge: "splash",
  wade: "wade",
  stroke: "swim_stroke",
};

export default function WaterEffects(): ReactElement {
  const physicsEngine = usePhysicsEngine();
  const localUid: string = useActiveUserUid();
  const world = useControlledPlayerWorldId();
  const trackerRef = useRef(createSplashTracker());
  const ripplesRef = useRef(createWaterRippleBuffer());
  const dropletsRef = useRef<ISplashDroplet[]>([]);
  const clockRef = useRef<number>(0);
  const dropletMeshRef = useRef<InstancedMesh>(null);
  // Droplets are little cubes of foam, pixel art like the rest
  const dropletGeometry = useMemo(() => new BoxGeometry(1, 1, 1), []);
  const dropletMaterial = useMemo(
    () => new MeshStandardMaterial({ color: new Color(WATER_FOAM_COLOR), roughness: 0.4 }),
    [],
  );

  useFrame(({ camera }, delta): void => {
    const dt: number = Math.min(Math.max(delta, 0), MAX_EFFECTS_STEP_SECONDS);
    clockRef.current += dt;
    const now: number = clockRef.current;

    const uniforms = getWaterMaterial().uniforms;
    uniforms.uTime.value = now;
    uniforms.uAmbient.value = sceneLighting.ambient;
    uniforms.uDirectional.value = sceneLighting.directional;
    uniforms.uSkyColor.value.copy(sceneLighting.sky);
    uniforms.uLightDirection.value.copy(sceneLighting.light_direction);
    uniforms.uRain.value = rainRingDensity(atmosphereFrame.precipitation, atmosphereFrame.snow);

    const sampleWater = terrainWaterSampler();
    const bodies: ISplashBody[] = [];
    const players = usePlayerMovementsStore.getState().player_positions;
    for (const [uid, movement] of Object.entries(players)) {
      if (movement.world !== world) {
        continue; // in another world, over other water
      }
      const local: boolean = uid === localUid && physicsEngine.hasPlayer(uid);
      const position = local ? physicsEngine.getRenderPosition(uid) : movement.position;
      const swimming: boolean = local
        ? useLocalPlayerSwimStore.getState().swimming
        : (movement.swimming ?? false);
      bodies.push({ id: uid, position, swimming });
    }
    for (const mob of Object.values(useMobsStore.getState().mobs)) {
      bodies.push({ id: `mob:${mob.mob_id}`, position: mob.position });
    }
    for (const splash of trackSplashes(trackerRef.current, bodies, sampleWater, now, dt)) {
      spawnSplashDroplets(dropletsRef.current, splash);
      pushWaterRipple(ripplesRef.current, {
        x: splash.x,
        z: splash.z,
        start: now,
        strength: SPLASH_RIPPLE_STRENGTH[splash.kind],
      });
      if (splash.id === localUid) {
        playSoundEffect(SPLASH_SOUNDS[splash.kind]);
      }
    }
    // Splashes asked for besides the bodies': fish biting at a float, a
    // float landing (their sound is the asker's)
    for (const request of drainWaterSplashRequests()) {
      spawnSplashDroplets(dropletsRef.current, { id: "request", kind: "stroke", ...request });
      pushWaterRipple(ripplesRef.current, { x: request.x, z: request.z, start: now, strength: request.strength });
    }
    writeWaterRippleUniform(ripplesRef.current, now, uniforms.uRipples.value);

    stepSplashDroplets(dropletsRef.current, dt);
    const mesh = dropletMeshRef.current;
    if (mesh) {
      const droplets = dropletsRef.current;
      for (let i = 0; i < droplets.length; i++) {
        const droplet = droplets[i]!;
        _matrix.makeScale(droplet.size, droplet.size, droplet.size);
        _matrix.setPosition(droplet.x, droplet.y, droplet.z);
        mesh.setMatrixAt(i, _matrix);
      }
      mesh.count = droplets.length;
      mesh.instanceMatrix.needsUpdate = true;
    }

    const level: number | null = sampleWater(camera.position.x, camera.position.z);
    const underwater: boolean = level !== null && camera.position.y < level;
    const store = useUnderwaterStore.getState();
    if (store.underwater !== underwater) {
      store.setUnderwater(underwater);
    }
  });

  return (
    <>
      <instancedMesh
        ref={dropletMeshRef}
        args={[dropletGeometry, dropletMaterial, MAX_SPLASH_DROPLETS]}
        // The droplets fly wherever splashes are; their bounds are never stale
        frustumCulled={false}
        onUpdate={(mesh: InstancedMesh): void => {
          mesh.instanceMatrix.setUsage(DynamicDrawUsage);
          mesh.count = 0;
        }}
      />
      {/** The rain splashing on the ground around the camera */}
      <RainSplashes />
    </>
  );
}
