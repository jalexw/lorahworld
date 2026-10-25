"use client";

// Birds.tsx
//
// Birds in the sky and on the ground, and bats at night — cosmetic,
// client-only and seeded from the world's clock and seed, so players
// standing together see the same flocks. Flocks wheel over the land by
// day (gulls over the sea and shore, crows over the dead forest, finches
// and swallows over the meadows), songbirds and crows come down near
// players to hop and peck and scatter when someone comes close, songbird
// flocks come home to their nests at dusk, and bats flit about at night
// and in the caves (`bird-world.ts`). Reads the shared atmosphere frame
// (`../atmosphere/atmosphere-frame-instance.ts`) and the stores outside
// React, so nothing here ever re-renders: every bird is an instance of
// its kind's three InstancedMeshes (body, each wing), written per frame
// (`render/bird-instances.ts`), and a kind with none about is hidden.

import { useEffect, useMemo, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { DynamicDrawUsage, InstancedMesh, Vector3, type Material } from "three";
import type { BlockType } from "@lorahworld/common/Blocks";
import useBlocksStore from "@/stores/useBlocksStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import { blockAtCell, type TBlockChunks } from "@/stores/block-chunks";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { atmosphereFrame } from "../atmosphere/atmosphere-frame-instance";
import { terrainOnlySampler, terrainSurfaceTypeSampler, terrainWaterSampler } from "../terrain/terrain-only-sampler";
import { BIRD_KIND_IDS, type BirdKindId } from "./bird-kinds";
import { createBirdConditions, resolveBirdConditions } from "./bird-conditions";
import type { IBirdTerrainSamplers } from "./bird-ground";
import type { IBirdPose } from "./bird-pose";
import { birdPresence, clearBirdPresence, noteBirdPresence } from "./bird-presence";
import { collectBirdScarers, createBirdScarerPool } from "./bird-scarers";
import { createBirdWorld, type IBirdWorldInput } from "./bird-world";
import { createBirdMaterial, getBirdModel } from "./model/bird-models";
import {
  MAX_BIRDS_PER_KIND,
  createBirdMatrixScratch,
  finishBirdInstances,
  writeBirdInstance,
  type IBirdKindMeshes,
} from "./render/bird-instances";
import { createNestFinder } from "./roost/nest-finder";

extend({ InstancedMesh });

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

function markInstancesDynamic(mesh: InstancedMesh): void {
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
}

/** One kind's body and wing meshes, registering themselves in its slot. */
function BirdKindMeshes({ kind, material, slot }: { kind: BirdKindId; material: Material; slot: IBirdKindMeshes }): ReactElement {
  const model = getBirdModel(kind);
  const parts = [
    { geometry: model.body, attach: (mesh: InstancedMesh | null): void => void (slot.body = mesh) },
    { geometry: model.wing_left, attach: (mesh: InstancedMesh | null): void => void (slot.left = mesh) },
    { geometry: model.wing_right, attach: (mesh: InstancedMesh | null): void => void (slot.right = mesh) },
  ];
  return (
    <>
      {parts.map(({ geometry, attach }, index) => (
        <instancedMesh
          key={index}
          ref={attach}
          args={[geometry, material, MAX_BIRDS_PER_KIND]}
          count={0}
          visible={false}
          onUpdate={markInstancesDynamic}
          // They fly about every frame: a bounding sphere computed once
          // would soon cull them wrongly, and a few dozen birds cost nothing
          frustumCulled={false}
          castShadow={false}
          receiveShadow={false}
        />
      ))}
    </>
  );
}

function Birds(): ReactElement {
  const material = useMemo(() => createBirdMaterial(), []);
  useEffect(() => (): void => material.dispose(), [material]);
  const slots = useMemo(
    () =>
      Object.fromEntries(
        BIRD_KIND_IDS.map((id): [BirdKindId, IBirdKindMeshes] => [
          id,
          { body: null, left: null, right: null, hinge: getBirdModel(id).hinge, count: 0 },
        ]),
      ) as Record<BirdKindId, IBirdKindMeshes>,
    [],
  );
  const frame = useMemo(() => {
    const world = createBirdWorld();
    const nests = createNestFinder();
    const scarers = createBirdScarerPool();
    const scratch = createBirdMatrixScratch();
    const camera = new Vector3();
    const state = { chunks: null as TBlockChunks | null };
    const samplers = {} as Mutable<IBirdTerrainSamplers>;
    const blockAt = (x: number, y: number, z: number): BlockType | undefined =>
      state.chunks ? blockAtCell(state.chunks, x, y, z)?.block_type : undefined;
    const input = {
      conditions: createBirdConditions(),
      samplers,
      blockAt,
      findNest: (x: number, z: number, radius: number) => (state.chunks ? nests.find(state.chunks, x, z, radius) : null),
    } as Mutable<IBirdWorldInput>;
    const sink = (kind: BirdKindId, pose: IBirdPose): void => {
      if (writeBirdInstance(slots[kind], pose, scratch)) {
        noteBirdPresence(birdPresence, kind, Math.hypot(pose.x - camera.x, pose.y - camera.y, pose.z - camera.z));
      }
    };
    return { world, scarers, camera, state, samplers, input, sink };
  }, [slots]);

  useFrame(({ camera }): void => {
    measurePerf("birds.frame", (): void => {
      const { world, scarers, state, samplers, input, sink } = frame;
      frame.camera.copy(camera.position);
      const chunks = useBlocksStore.getState().block_chunks;
      input.blocks_changed = chunks !== state.chunks;
      state.chunks = chunks;
      samplers.ground = terrainOnlySampler();
      samplers.water = terrainWaterSampler();
      samplers.surface = terrainSurfaceTypeSampler();
      resolveBirdConditions(atmosphereFrame, input.conditions);
      input.world = atmosphereFrame.world;
      input.world_seed = atmosphereFrame.world_seed;
      input.now_s = atmosphereFrame.world_time_ms / 1000;
      input.camera_x = camera.position.x;
      input.camera_z = camera.position.z;
      input.view_distance = atmosphereFrame.view_distance;
      input.scarers = collectBirdScarers(
        usePlayerMovementsStore.getState().player_positions,
        atmosphereFrame.world,
        scarers,
      );
      for (const id of BIRD_KIND_IDS) {
        slots[id].count = 0;
      }
      clearBirdPresence(birdPresence);
      world.update(input, sink);
      for (const id of BIRD_KIND_IDS) {
        finishBirdInstances(slots[id]);
      }
    });
  });

  return (
    <>
      {BIRD_KIND_IDS.map((id) => (
        <BirdKindMeshes key={id} kind={id} material={material} slot={slots[id]} />
      ))}
    </>
  );
}

export { Birds };
export default Birds;
