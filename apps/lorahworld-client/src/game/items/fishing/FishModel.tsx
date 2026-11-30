"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { BoxGeometry, ConeGeometry, CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry } from "three";
import { FISH_MODEL_SPECS, type FishModelItemTypeId, type IFishModelSpec } from "./fish-palettes";

extend({ BoxGeometry, ConeGeometry, CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry });

/** Where the body starts above the fist: the tail's root. */
const TAIL_ROOT_Y = 0.07;

type V3 = [number, number, number];

function Part({
  position,
  scale,
  rotation,
  color,
  emissive,
}: {
  position: V3;
  scale: V3;
  rotation?: V3;
  color: string;
  emissive?: string;
}): ReactElement {
  return (
    <mesh position={position} scale={scale} rotation={rotation}>
      <sphereGeometry args={[1, 12, 8]} />
      <meshStandardMaterial
        color={color}
        roughness={0.55}
        emissive={emissive ?? "#000000"}
        emissiveIntensity={emissive ? 0.45 : 0}
      />
    </mesh>
  );
}

/** The tail fin: two lobes forking down from the root, flat side to side. */
function Tail({ spec }: { spec: IFishModelSpec }): ReactElement {
  const lobe: V3 = [spec.thickness * 0.12, spec.depth * 0.42, spec.depth * 0.16];
  return (
    <>
      <Part position={[0, 0.02, spec.depth * 0.16]} scale={lobe} rotation={[-0.55, 0, 0]} color={spec.fin} />
      <Part position={[0, 0.02, -spec.depth * 0.16]} scale={lobe} rotation={[0.55, 0, 0]} color={spec.fin} />
      <mesh position={[0, TAIL_ROOT_Y - 0.005, 0]}>
        <cylinderGeometry args={[spec.depth * 0.16, spec.depth * 0.12, 0.05, 8]} />
        <meshStandardMaterial color={spec.flank} roughness={0.55} />
      </mesh>
    </>
  );
}

/** The markings over a fish's flanks. */
function Markings({ spec, center }: { spec: IFishModelSpec; center: number }): ReactElement | null {
  const half = spec.length / 2;
  switch (spec.marking) {
    case "bands":
      return (
        <>
          {[-0.22, 0, 0.22].map((along) => {
            const girth = Math.sqrt(Math.max(0, 1 - along * along * 4));
            return (
              <Part
                key={along}
                position={[0, center + along * spec.length, 0]}
                scale={[(spec.thickness / 2) * girth * 1.04, spec.length * 0.035, (spec.depth / 2) * girth * 1.04]}
                color={spec.marking_color}
              />
            );
          })}
        </>
      );
    case "stripe":
      return (
        <>
          {[-1, 1].map((side) => (
            <Part
              key={side}
              position={[side * spec.thickness * 0.4, center, 0]}
              scale={[spec.thickness * 0.12, half * 0.78, spec.depth * 0.08]}
              color={spec.marking_color}
            />
          ))}
        </>
      );
    case "spots":
    case "scales":
      return (
        <>
          {[-0.25, -0.05, 0.15, 0.3].flatMap((along, i) =>
            [-1, 1].map((side) => (
              <mesh
                key={`${along}:${side}`}
                position={[side * spec.thickness * 0.44, center + along * spec.length, spec.depth * (i % 2 ? 0.22 : 0.08)]}
              >
                <sphereGeometry args={[spec.depth * 0.06, 6, 4]} />
                <meshStandardMaterial
                  color={spec.marking_color}
                  roughness={spec.marking === "scales" ? 0.25 : 0.6}
                  metalness={spec.marking === "scales" ? 0.4 : 0}
                />
              </mesh>
            )),
          )}
        </>
      );
    case "grill":
      return (
        <>
          {[-0.2, 0, 0.2].flatMap((along) =>
            [-1, 1].map((side) => (
              <mesh
                key={`${along}:${side}`}
                position={[side * spec.thickness * 0.47, center + along * spec.length, 0]}
                rotation={[0.6, 0, 0]}
              >
                <boxGeometry args={[0.006, spec.length * 0.04, spec.depth * 0.8]} />
                <meshStandardMaterial color={spec.marking_color} roughness={0.9} />
              </mesh>
            )),
          )}
        </>
      );
    case "none":
      return null;
  }
}

/**
 * 3D model for the fish (and grilled fish): held by the tail, the head up —
 * a plump body with its back, flank and belly in the icon's colours, a
 * forked tail, a dorsal fin, side fins and eyes, and the species' markings;
 * the pufferfish a spiky ball, the moonfish a glowing disc. Follows the
 * held-item convention (see {@link HeldItemModel}): the fist at the origin,
 * the fish up +Y, its back toward +Z.
 */
export default function FishModel({ item_type_id }: { item_type_id: FishModelItemTypeId }): ReactElement {
  const spec = FISH_MODEL_SPECS[item_type_id];
  const length: number = spec.shape === "puffer" ? spec.depth : spec.length;
  const center: number = TAIL_ROOT_Y + length / 2;
  const radii: V3 = [spec.thickness / 2, length / 2, spec.depth / 2];
  const glow: string | undefined = spec.glow ? spec.flank : undefined;
  const eyeY: number = center + length * (spec.shape === "fish" ? 0.34 : 0.22);
  return (
    <group>
      <Tail spec={spec} />
      {/* The body: the flank, the darker back over it, the paler belly under it */}
      <Part position={[0, center, 0]} scale={radii} color={spec.flank} emissive={glow} />
      <Part
        position={[0, center, spec.depth * 0.13]}
        scale={[radii[0] * 0.94, radii[1] * 0.95, radii[2] * 0.88]}
        color={spec.back}
        emissive={glow}
      />
      <Part
        position={[0, center, -spec.depth * 0.13]}
        scale={[radii[0] * 0.94, radii[1] * 0.9, radii[2] * 0.88]}
        color={spec.belly}
        emissive={glow}
      />
      {/* The dorsal fin along the back, the side fins behind the gills */}
      <Part
        position={[0, center + length * 0.04, spec.depth * 0.5]}
        scale={[spec.thickness * 0.08, length * 0.22, spec.depth * 0.2]}
        color={spec.fin}
      />
      {[-1, 1].map((side) => (
        <Part
          key={side}
          position={[side * spec.thickness * 0.5, center + length * 0.18, -spec.depth * 0.1]}
          scale={[spec.thickness * 0.06, length * 0.1, spec.depth * 0.14]}
          rotation={[0.4, 0, side * 0.3]}
          color={spec.fin}
        />
      ))}
      {/* The eyes */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * spec.thickness * 0.42, eyeY, spec.depth * 0.12]}>
          <sphereGeometry args={[Math.max(0.012, spec.depth * 0.08), 8, 6]} />
          <meshStandardMaterial color={spec.eye} roughness={0.2} />
        </mesh>
      ))}
      {/* The pufferfish's spikes, standing out all round */}
      {spec.shape === "puffer" &&
        Array.from({ length: 14 }, (_, i) => {
          const y = 1 - ((i + 0.5) / 14) * 2;
          const ring = Math.sqrt(1 - y * y);
          const angle = i * 2.39996;
          const direction: V3 = [Math.cos(angle) * ring, y, Math.sin(angle) * ring];
          return (
            <mesh
              key={i}
              position={[
                direction[0] * radii[0] * 1.02,
                center + direction[1] * radii[1] * 1.02,
                direction[2] * radii[2] * 1.02,
              ]}
              rotation={[Math.atan2(direction[2], direction[1]), 0, -Math.atan2(direction[0], Math.hypot(direction[1], direction[2]))]}
            >
              <coneGeometry args={[0.012, 0.05, 5]} />
              <meshStandardMaterial color={spec.marking === "spots" ? spec.belly : spec.fin} roughness={0.6} />
            </mesh>
          );
        })}
      {/* The golden carp's barbels */}
      {spec.whiskers &&
        [-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * spec.thickness * 0.25, center + length * 0.5, -spec.depth * 0.12]}
            rotation={[0.9, 0, side * 0.5]}
          >
            <cylinderGeometry args={[0.004, 0.003, 0.07, 4]} />
            <meshStandardMaterial color={spec.fin} roughness={0.6} />
          </mesh>
        ))}
      <Markings spec={spec} center={center} />
    </group>
  );
}
