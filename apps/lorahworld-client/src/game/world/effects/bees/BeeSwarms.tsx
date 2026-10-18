"use client";

// BeeSwarms.tsx
//
// Bees flying between each nearby hive and the flowers around it — purely
// cosmetic. Every bee is one instance of a single InstancedMesh (one draw
// call for all of them), its matrix written each frame from the pure flight
// path (`bee-flight.ts`); which hives have bees, and their flowers, comes
// from the throttled selection (`bee-swarm-tracker.ts`), read from the
// block store outside React so a block edit never re-renders this.

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  DynamicDrawUsage,
  Euler,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";
import useBlocksStore from "@/stores/useBlocksStore";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { createBeeMaterial, getBeeGeometry } from "./bee-appearance";
import { createBeeFlightSample, sampleBeeFlight } from "./bee-flight";
import { MAX_BEE_INSTANCES } from "./bee-swarm-selection";
import { createBeeSwarmTracker } from "./bee-swarm-tracker";

extend({ InstancedMesh });

/** Reused every frame so drawing the bees allocates nothing. */
function createFrameScratch() {
  return {
    sample: createBeeFlightSample(),
    euler: new Euler(0, 0, 0, "YXZ"),
    quaternion: new Quaternion(),
    position: new Vector3(),
    scale: new Vector3(1, 1, 1),
    matrix: new Matrix4(),
  };
}

export default function BeeSwarms(): ReactElement {
  const meshRef = useRef<InstancedMesh>(null);
  const geometry = getBeeGeometry();
  const material = useMemo(() => createBeeMaterial(), []);
  useEffect(() => (): void => material.dispose(), [material]);
  const tracker = useMemo(() => createBeeSwarmTracker({ measure: measurePerf }), []);
  const scratch = useMemo(() => createFrameScratch(), []);

  useFrame(({ camera, clock }): void => {
    const mesh = meshRef.current;
    if (!mesh) {
      return;
    }
    measurePerf("bees.frame", (): void => {
      const { position: viewer } = camera;
      const swarms = tracker.update(
        useBlocksStore.getState().block_chunks,
        viewer.x,
        viewer.y,
        viewer.z,
      );
      const time: number = clock.elapsedTime;
      const { sample, euler, quaternion, position, scale, matrix } = scratch;
      let count = 0;
      for (const swarm of swarms) {
        for (let bee = 0; bee < swarm.bee_count && count < MAX_BEE_INSTANCES; bee++) {
          sampleBeeFlight(swarm, bee, time, sample);
          if (!sample.visible) {
            continue;
          }
          // The body points along +z: yaw about y, then tip the nose (a
          // positive x rotation would dip it, hence the minus)
          euler.set(-sample.pitch, sample.yaw, 0);
          quaternion.setFromEuler(euler);
          position.set(sample.x, sample.y, sample.z);
          matrix.compose(position, quaternion, scale);
          mesh.setMatrixAt(count++, matrix);
        }
      }
      mesh.count = count;
      mesh.visible = count > 0;
      if (count > 0) {
        mesh.instanceMatrix.needsUpdate = true;
      }
    });
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, MAX_BEE_INSTANCES]}
      count={0}
      visible={false}
      onUpdate={(mesh: InstancedMesh): void => {
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      }}
      // The bees move every frame, so a bounding sphere computed once would
      // soon cull them wrongly; a few dozen tiny bees cost nothing to draw
      frustumCulled={false}
      castShadow={false}
      receiveShadow={false}
    />
  );
}
