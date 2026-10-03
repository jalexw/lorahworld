"use client";

// spider-parts.tsx
//
// The spiders' palettes, jointed legs and eyes (see SpiderModel.tsx): each
// leg a group the model swings and lifts from the frame loop through its
// refs, laid out by spider-legs.ts.

import type { ReactElement, RefObject } from "react";
import type { Group, MeshStandardMaterial } from "three";
import { limbSegmentBetween, type ILimbSegment } from "./limb-segment";
import { SPIDER_FOOT, SPIDER_KNEE, type ISpiderLeg } from "./spider-legs";

/** How a spider is coloured. */
export interface ISpiderPalette {
  readonly body: string;
  readonly legs: string;
  /** The marking on its abdomen. */
  readonly marking: string;
  readonly eyes: string;
}

export const CAVE_SPIDER_PALETTE: ISpiderPalette = {
  body: "#3b302a",
  legs: "#2a221e",
  marking: "#8a6238",
  eyes: "#ff3b24",
};

export const BROODMOTHER_PALETTE: ISpiderPalette = {
  body: "#2b1f36",
  legs: "#1d1524",
  // A pale skull-like blotch on her back
  marking: "#ddd2bf",
  eyes: "#ffb21a",
};

const UPPER_LEG: ILimbSegment = limbSegmentBetween([0, 0], SPIDER_KNEE);
const LOWER_LEG: ILimbSegment = limbSegmentBetween(SPIDER_KNEE, SPIDER_FOOT);

/** One jointed leg, hanging from the body and swinging about its hip. */
export function SpiderLeg({
  leg,
  legRef,
  liftRef,
  legMaterial,
}: {
  leg: ISpiderLeg;
  legRef: RefObject<Group | null>;
  liftRef: RefObject<Group | null>;
  legMaterial: MeshStandardMaterial;
}): ReactElement {
  return (
    <group ref={legRef} position={[...leg.attach]} rotation={[0, leg.yaw, 0]}>
      <group ref={liftRef}>
        <mesh
          position={[...UPPER_LEG.position]}
          rotation={[0, 0, UPPER_LEG.rotationZ]}
          material={legMaterial}
        >
          <cylinderGeometry args={[0.025, 0.035, UPPER_LEG.length, 6]} />
        </mesh>
        <mesh position={[SPIDER_KNEE[0], SPIDER_KNEE[1], 0]} material={legMaterial}>
          <sphereGeometry args={[0.035, 6, 5]} />
        </mesh>
        <mesh
          position={[...LOWER_LEG.position]}
          rotation={[0, 0, LOWER_LEG.rotationZ]}
          material={legMaterial}
        >
          <cylinderGeometry args={[0.012, 0.025, LOWER_LEG.length, 6]} />
        </mesh>
      </group>
    </group>
  );
}

/** A cluster of glowing eyes on the front of the head: two big, four small. */
export function SpiderEyes({ color }: { color: string }): ReactElement {
  const eyes: readonly [x: number, y: number, z: number, r: number][] = [
    [-0.055, 0.37, 0.3, 0.035],
    [0.055, 0.37, 0.3, 0.035],
    [-0.11, 0.39, 0.25, 0.02],
    [0.11, 0.39, 0.25, 0.02],
    [-0.03, 0.42, 0.27, 0.018],
    [0.03, 0.42, 0.27, 0.018],
  ];
  return (
    <>
      {eyes.map(([x, y, z, r]) => (
        <mesh key={`${x},${y}`} position={[x, y, z]}>
          <sphereGeometry args={[r, 8, 6]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} roughness={0.3} />
        </mesh>
      ))}
    </>
  );
}
