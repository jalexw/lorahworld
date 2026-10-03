"use client";

import { useRef, type ReactElement, type RefObject } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  type Group,
} from "three";
import { DEMON_KING_CAST_HEIGHT } from "@lorahworld/common/Combat";
import type { MobModelProps } from "./MobModelProps";
import { advanceGaitPhase, gaitAmplitude, horizontalSpeed } from "./animal-gait";
import useSharedMobMaterial from "./use-shared-mob-material";

extend({ Mesh, MeshStandardMaterial, BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry });

const SKIN_COLOR = "#7a1e1e";
const ARMOUR_COLOR = "#1c1618";
const CAPE_COLOR = "#3a0a12";
const HORN_COLOR = "#e2d4b4";
const CROWN_COLOR = "#2e2a2e";
const FIRE_COLOR = "#ff7a1a";

const HIP_HEIGHT = 1.3;
const SHOULDER_HEIGHT = 2.38;
/** Where his raised left hand holds the gathering meteor (x, and forward). */
const CAST_HAND: readonly [number, number] = [-0.72, 0.32];
/** World units per full cycle of his stride. */
const STRIDE_LENGTH = 2.8;
const FULL_STRIDE_SPEED = 3.6;
const LEG_SWING = 0.35;

/** Height above his base to float the Demon King's health bar: clear of his horns. */
export const DEMON_KING_HEALTH_BAR_HEIGHT = 3.75 as const satisfies number;

function KingLeg({ side, legRef, skin, armour }: { side: -1 | 1; legRef: RefObject<Group | null>; skin: MeshStandardMaterial; armour: MeshStandardMaterial }): ReactElement {
  return (
    <group ref={legRef} position={[side * 0.3, HIP_HEIGHT, 0]}>
      <mesh position={[0, -0.32, 0]} material={armour}>
        <cylinderGeometry args={[0.2, 0.16, 0.66, 8]} />
      </mesh>
      {/* A backward-bent shank down to a cloven hoof */}
      <mesh position={[0, -0.86, -0.08]} rotation={[0.25, 0, 0]} material={skin}>
        <cylinderGeometry args={[0.14, 0.1, 0.62, 8]} />
      </mesh>
      <mesh position={[0, -1.22, 0.04]} material={armour}>
        <boxGeometry args={[0.24, 0.16, 0.32]} />
      </mesh>
    </group>
  );
}

/** His head: a heavy brow over burning eyes, great curling horns, an iron crown. */
function KingHead({ skin, fire }: { skin: MeshStandardMaterial; fire: MeshStandardMaterial }): ReactElement {
  return (
    <group position={[0, SHOULDER_HEIGHT + 0.36, 0.06]}>
      <mesh scale={[0.9, 1, 0.95]} material={skin}>
        <sphereGeometry args={[0.3, 12, 10]} />
      </mesh>
      <mesh position={[0, -0.16, 0.16]} scale={[1, 0.6, 0.8]} material={skin}>
        <sphereGeometry args={[0.2, 10, 8]} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.11, 0.04, 0.26]} scale={[1.3, 0.6, 0.6]} material={fire}>
            <sphereGeometry args={[0.04, 6, 5]} />
          </mesh>
          {/* A horn sweeping out from the temple, then curling up */}
          <mesh position={[side * 0.34, 0.16, 0]} rotation={[0, 0, side * -1.2]}>
            <coneGeometry args={[0.08, 0.36, 8]} />
            <meshStandardMaterial color={HORN_COLOR} roughness={0.5} />
          </mesh>
          <mesh position={[side * 0.52, 0.38, -0.02]} rotation={[0, 0, side * -0.2]}>
            <coneGeometry args={[0.06, 0.36, 8]} />
            <meshStandardMaterial color={HORN_COLOR} roughness={0.5} />
          </mesh>
        </group>
      ))}
      {/* The crown: a band of black iron set with spikes */}
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.24, 0.26, 0.1, 10, 1, true]} />
        <meshStandardMaterial color={CROWN_COLOR} metalness={0.7} roughness={0.4} side={DoubleSide} />
      </mesh>
      {[0, 1, 2, 3, 4, 5, 6].map((index) => {
        const angle = (index / 7) * Math.PI * 2;
        return (
          <mesh key={index} position={[Math.sin(angle) * 0.24, 0.36, Math.cos(angle) * 0.24]}>
            <coneGeometry args={[0.035, 0.16, 4]} />
            <meshStandardMaterial color={CROWN_COLOR} metalness={0.7} roughness={0.4} />
          </mesh>
        );
      })}
    </group>
  );
}

/**
 * The Demon King: a giant half again a man's height, red-skinned, horned
 * and crowned in black iron, armoured over his chest and thighs, a ragged
 * crimson cape at his back. His right hand drags a great cleaver; his left
 * is raised, a meteor of hellfire gathering in it at the
 * `DEMON_KING_CAST_HEIGHT` the server hurls his meteors from. He strides
 * with his speed, his cape swinging, and stands breathing slow and deep,
 * the fire in his hand churning. His skin and armour flash when hit (the
 * skin's material is the body's). Origin on the ground between his
 * hooves, facing +z.
 */
export default function DemonKingModel({ bodyMaterialRef, movementRef }: MobModelProps): ReactElement {
  const skin = useSharedMobMaterial(bodyMaterialRef, { color: SKIN_COLOR, roughness: 0.75, flatShading: true });
  const armour = useSharedMobMaterial(undefined, { color: ARMOUR_COLOR, roughness: 0.4, metalness: 0.6, flatShading: true });
  const fire = useSharedMobMaterial(undefined, { color: FIRE_COLOR, emissive: FIRE_COLOR, emissiveIntensity: 2 });
  const leftLegRef = useRef<Group | null>(null);
  const rightLegRef = useRef<Group | null>(null);
  const bodyRef = useRef<Group | null>(null);
  const capeRef = useRef<Group | null>(null);
  const meteorRef = useRef<Mesh | null>(null);
  const gaitPhaseRef = useRef<number>(0);

  useFrame((state, delta) => {
    const speed: number = horizontalSpeed(movementRef?.current?.velocity);
    const phase: number = advanceGaitPhase(gaitPhaseRef.current, speed, delta, STRIDE_LENGTH);
    gaitPhaseRef.current = phase;
    const amplitude: number = gaitAmplitude(speed, FULL_STRIDE_SPEED);
    const swing: number = Math.sin(phase) * amplitude;
    const time: number = state.clock.elapsedTime;
    if (leftLegRef.current) leftLegRef.current.rotation.x = swing * LEG_SWING;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -swing * LEG_SWING;
    if (bodyRef.current) {
      bodyRef.current.position.y = Math.abs(Math.cos(phase)) * 0.05 * amplitude + Math.sin(time * 0.9) * 0.015;
      bodyRef.current.rotation.z = swing * 0.04;
    }
    if (capeRef.current) capeRef.current.rotation.x = 0.12 + amplitude * 0.25 + Math.sin(time * 1.3) * 0.04;
    const meteor = meteorRef.current;
    if (meteor) {
      meteor.rotation.y = time * 2;
      meteor.scale.setScalar(1 + Math.sin(time * 5) * 0.1);
    }
  });

  return (
    <group>
      <KingLeg side={-1} legRef={leftLegRef} skin={skin} armour={armour} />
      <KingLeg side={1} legRef={rightLegRef} skin={skin} armour={armour} />
      <group ref={bodyRef}>
        {/* Belt, the armoured chest, and pauldrons */}
        <mesh position={[0, HIP_HEIGHT + 0.08, 0]} material={armour}>
          <boxGeometry args={[0.8, 0.26, 0.5]} />
        </mesh>
        <mesh position={[0, 1.66, 0]} material={skin}>
          <boxGeometry args={[0.74, 0.44, 0.44]} />
        </mesh>
        <mesh position={[0, 2.08, 0.02]} material={armour}>
          <boxGeometry args={[1, 0.6, 0.56]} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.58, SHOULDER_HEIGHT, 0]} scale={[1.2, 0.75, 1.1]} material={armour}>
            <sphereGeometry args={[0.24, 8, 6]} />
          </mesh>
        ))}
        <KingHead skin={skin} fire={fire} />
        {/* The cape, hanging from his shoulders */}
        <group ref={capeRef} position={[0, SHOULDER_HEIGHT + 0.02, -0.3]}>
          <mesh position={[0, -1.05, -0.02]}>
            <boxGeometry args={[1.05, 2.1, 0.04]} />
            <meshStandardMaterial color={CAPE_COLOR} roughness={1} />
          </mesh>
        </group>
        {/* The left arm raised, the meteor gathering in his hand */}
        <mesh position={[CAST_HAND[0] + 0.04, SHOULDER_HEIGHT + 0.16, CAST_HAND[1] / 2]} rotation={[-0.4, 0, 0.25]} material={skin}>
          <cylinderGeometry args={[0.12, 0.1, 0.6, 8]} />
        </mesh>
        <mesh position={[CAST_HAND[0], DEMON_KING_CAST_HEIGHT - 0.18, CAST_HAND[1]]} material={skin}>
          <sphereGeometry args={[0.11, 8, 6]} />
        </mesh>
        <mesh ref={meteorRef} position={[CAST_HAND[0], DEMON_KING_CAST_HEIGHT, CAST_HAND[1]]} material={fire}>
          <sphereGeometry args={[0.16, 8, 6]} />
        </mesh>
        {/* The right arm hanging, dragging his cleaver */}
        <group position={[0.66, SHOULDER_HEIGHT - 0.1, 0]} rotation={[-0.2, 0, -0.12]}>
          <mesh position={[0, -0.45, 0]} material={skin}>
            <cylinderGeometry args={[0.13, 0.11, 0.9, 8]} />
          </mesh>
          <mesh position={[0, -0.95, 0.05]} material={skin}>
            <sphereGeometry args={[0.12, 8, 6]} />
          </mesh>
          <mesh position={[0, -1.25, 0.12]} material={armour}>
            <boxGeometry args={[0.06, 0.36, 0.06]} />
          </mesh>
          <mesh position={[0, -1.72, 0.28]} material={armour}>
            <boxGeometry args={[0.05, 0.62, 0.42]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
