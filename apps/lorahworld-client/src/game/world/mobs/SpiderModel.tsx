"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  ConeGeometry,
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  type Group,
} from "three";
import { BROODMOTHER_BODY_SCALE } from "@lorahworld/common/Combat";
import type { MobModelProps } from "./MobModelProps";
import { advanceGaitPhase, easeToward, gaitAmplitude, horizontalSpeed } from "./animal-gait";
import { SPIDER_HIP_HEIGHT, SPIDER_LEGS, spiderLegPose } from "./spider-legs";
import {
  BROODMOTHER_PALETTE,
  CAVE_SPIDER_PALETTE,
  SpiderEyes,
  SpiderLeg,
  type ISpiderPalette,
} from "./spider-parts";
import useSharedMobMaterial from "./use-shared-mob-material";

extend({ Mesh, MeshStandardMaterial, SphereGeometry, CylinderGeometry, ConeGeometry });

/** World units covered per gait cycle (at the cave spider's size). */
const STRIDE_LENGTH = 0.9;
/** Speed at which the legs swing through their full stride. */
const FULL_STRIDE_SPEED = 4;

/** Height above its base to float a spider's health bar (times its scale). */
export const SPIDER_HEALTH_BAR_HEIGHT = 0.95 as const satisfies number;

/**
 * A spider: a hairy cephalothorax and a swollen abdomen with a pale
 * marking, eight jointed legs, fangs and a cluster of glowing eyes. It
 * scuttles in an alternating tetrapod gait with its speed (`spider-legs.ts`)
 * and, standing still, twitches its legs and pulses its abdomen. Drawn at
 * `scale` times a cave spider's size in the given palette; sits on the
 * ground with its origin under its body, facing +z (the server's mob
 * position convention).
 */
export function SpiderModel({
  bodyMaterialRef,
  movementRef,
  palette,
  scale,
}: MobModelProps & { palette: ISpiderPalette; scale: number }): ReactElement {
  const bodyMaterial = useSharedMobMaterial(bodyMaterialRef, { color: palette.body, roughness: 0.85 });
  const legMaterial = useSharedMobMaterial(undefined, { color: palette.legs, roughness: 0.8 });
  const legRefs = useRef(SPIDER_LEGS.map(() => ({ current: null as Group | null })));
  const liftRefs = useRef(SPIDER_LEGS.map(() => ({ current: null as Group | null })));
  const abdomenRef = useRef<Group | null>(null);
  const gaitPhaseRef = useRef<number>(0);
  const twitchOffsetRef = useRef<number>(Math.random() * Math.PI * 2);

  useFrame((state, delta) => {
    const speed: number = horizontalSpeed(movementRef?.current?.velocity) / scale;
    gaitPhaseRef.current = advanceGaitPhase(gaitPhaseRef.current, speed, delta, STRIDE_LENGTH);
    const amplitude: number = gaitAmplitude(speed, FULL_STRIDE_SPEED);
    const time: number = state.clock.elapsedTime + twitchOffsetRef.current;
    SPIDER_LEGS.forEach((leg, index) => {
      const pose = spiderLegPose(leg, gaitPhaseRef.current, amplitude);
      // Standing still, now and then a leg tests the ground
      const twitch: number =
        amplitude === 0 ? Math.max(0, Math.sin(time * 2.3 + index * 1.7) - 0.92) * 2 : 0;
      const legGroup = legRefs.current[index]?.current;
      if (legGroup) {
        legGroup.rotation.y = leg.yaw + pose.swing;
      }
      const lift = liftRefs.current[index]?.current;
      if (lift) {
        lift.rotation.z = easeToward(lift.rotation.z, pose.lift + twitch, delta, 0.05);
      }
    });
    const abdomen = abdomenRef.current;
    if (abdomen) {
      const pulse: number = 1 + Math.sin(time * 1.6) * 0.03;
      abdomen.scale.set(pulse, pulse, pulse);
      abdomen.rotation.x = Math.sin(gaitPhaseRef.current * 2) * 0.05 * amplitude;
    }
  });

  return (
    <group scale={[scale, scale, scale]}>
      {SPIDER_LEGS.map((leg, index) => (
        <SpiderLeg
          key={index}
          leg={leg}
          legRef={legRefs.current[index]!}
          liftRef={liftRefs.current[index]!}
          legMaterial={legMaterial}
        />
      ))}

      {/* The cephalothorax, the legs' anchor */}
      <mesh position={[0, SPIDER_HIP_HEIGHT, 0.12]} scale={[1, 0.72, 1.15]} material={bodyMaterial}>
        <sphereGeometry args={[0.19, 14, 10]} />
      </mesh>

      {/* The swollen abdomen, pivoting where it joins */}
      <group ref={abdomenRef} position={[0, SPIDER_HIP_HEIGHT + 0.04, -0.05]}>
        <mesh position={[0, 0.04, -0.28]} scale={[1, 0.85, 1.2]} material={bodyMaterial}>
          <sphereGeometry args={[0.27, 16, 12]} />
        </mesh>
        <mesh position={[0, 0.25, -0.3]} scale={[0.75, 0.25, 1.05]}>
          <sphereGeometry args={[0.15, 10, 8]} />
          <meshStandardMaterial color={palette.marking} roughness={0.7} />
        </mesh>
      </group>

      {/* Fangs, curving down under the eyes */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.05, 0.22, 0.3]} rotation={[Math.PI - 0.3, 0, 0]}>
          <coneGeometry args={[0.025, 0.11, 6]} />
          <meshStandardMaterial color="#d9cdb6" roughness={0.5} />
        </mesh>
      ))}

      <SpiderEyes color={palette.eyes} />
    </group>
  );
}

/** The cave spider, at its own size. */
export function CaveSpiderModel(props: MobModelProps): ReactElement {
  return <SpiderModel {...props} palette={CAVE_SPIDER_PALETTE} scale={1} />;
}

/** The broodmother: the cave spider grown `BROODMOTHER_BODY_SCALE` times as big. */
export function BroodmotherModel(props: MobModelProps): ReactElement {
  return <SpiderModel {...props} palette={BROODMOTHER_PALETTE} scale={BROODMOTHER_BODY_SCALE} />;
}

export default CaveSpiderModel;
