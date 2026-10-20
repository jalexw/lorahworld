"use client";

import type { ComponentType, ReactElement } from "react";
import { extend } from "@react-three/fiber";
import {
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  OctahedronGeometry,
  SphereGeometry,
} from "three";
import type { WandTipShape } from "@/game/world/textures/wand-sprites";
import type { IWandModelLook } from "../wand-palettes";

extend({
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  OctahedronGeometry,
  SphereGeometry,
});

interface IWandTipProps {
  look: IWandModelLook;
}

/** A cut gem standing up out of the collar, lit from within. */
function CrystalTip({ look }: IWandTipProps): ReactElement {
  return (
    <mesh scale={[1, 1.9, 1]}>
      <octahedronGeometry args={[0.03, 0]} />
      <meshStandardMaterial
        color={look.tip_body}
        emissive={look.tip_highlight}
        emissiveIntensity={0.9}
        roughness={0.15}
        metalness={0.1}
        flatShading
      />
    </mesh>
  );
}

/** A splinter of clear ice, a smaller one jutting from its side. */
function ShardTip({ look }: IWandTipProps): ReactElement {
  const ice = (
    <meshStandardMaterial
      color={look.tip_body}
      emissive={look.tip_highlight}
      emissiveIntensity={0.5}
      roughness={0.1}
      transparent
      opacity={0.85}
      flatShading
    />
  );
  return (
    <group>
      <mesh position={[0, 0.02, 0]}>
        <coneGeometry args={[0.022, 0.11, 6]} />
        {ice}
      </mesh>
      <mesh position={[0.016, -0.005, 0]} rotation={[0, 0, -0.65]}>
        <coneGeometry args={[0.011, 0.05, 5]} />
        {ice}
      </mesh>
    </group>
  );
}

/** A glowing bead in a soft shell, cradled by two prongs of the collar. */
function OrbTip({ look }: IWandTipProps): ReactElement {
  return (
    <group>
      <mesh>
        <sphereGeometry args={[0.026, 12, 12]} />
        <meshStandardMaterial
          color={look.tip_core}
          emissive={look.tip_body}
          emissiveIntensity={1.6}
          roughness={0.3}
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.036, 12, 12]} />
        <meshStandardMaterial
          color={look.tip_body}
          emissive={look.tip_body}
          emissiveIntensity={0.8}
          transparent
          opacity={0.4}
          roughness={0.4}
        />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.022, -0.03, 0]} rotation={[0, 0, side * -0.55]}>
          <cylinderGeometry args={[0.004, 0.006, 0.04, 5]} />
          <meshStandardMaterial color={look.collar} metalness={look.collar_metalness} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

/** A white feather bound on, its plume sweeping up and aside. */
function FeatherTip({ look }: IWandTipProps): ReactElement {
  return (
    <group rotation={[0, 0, -0.35]} position={[0.01, 0.02, 0]}>
      <mesh scale={[0.32, 1.7, 0.1]}>
        <sphereGeometry args={[0.04, 10, 8]} />
        <meshStandardMaterial
          color={look.tip_highlight}
          emissive={look.tip_body}
          emissiveIntensity={0.35}
          roughness={0.8}
        />
      </mesh>
      <mesh position={[0, -0.02, 0.002]}>
        <cylinderGeometry args={[0.0025, 0.003, 0.13, 4]} />
        <meshStandardMaterial color={look.tip_core} roughness={0.6} />
      </mesh>
    </group>
  );
}

/** A lumpy pebble of bedrock gripped by three roots of the wood. */
function PebbleTip({ look }: IWandTipProps): ReactElement {
  return (
    <group>
      <mesh rotation={[0.4, 0.7, 0.2]}>
        <dodecahedronGeometry args={[0.032, 0]} />
        <meshStandardMaterial color={look.tip_body} roughness={1} flatShading />
      </mesh>
      {[0, 1, 2].map((index) => {
        const angle: number = (index / 3) * Math.PI * 2;
        return (
          <mesh
            key={index}
            position={[Math.sin(angle) * 0.022, -0.02, Math.cos(angle) * 0.022]}
            rotation={[Math.cos(angle) * 0.6, 0, -Math.sin(angle) * 0.6]}
          >
            <cylinderGeometry args={[0.004, 0.006, 0.045, 5]} />
            <meshStandardMaterial color={look.wood_shade} roughness={0.9} />
          </mesh>
        );
      })}
    </group>
  );
}

/** A warm glowing bud opening between two leaves. */
function BudTip({ look }: IWandTipProps): ReactElement {
  return (
    <group>
      <mesh scale={[1, 1.35, 1]}>
        <sphereGeometry args={[0.022, 10, 10]} />
        <meshStandardMaterial
          color={look.tip_core}
          emissive={look.tip_body}
          emissiveIntensity={1.3}
          roughness={0.4}
        />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.024, -0.012, 0]}
          rotation={[0, 0, side * -0.7]}
          scale={[0.45, 1.25, 0.15]}
        >
          <sphereGeometry args={[0.024, 8, 6]} />
          <meshStandardMaterial color={look.accent_color} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

/** Each tip shape's model, centred on the tip point above the collar. */
export const WAND_TIP_MODELS: Record<WandTipShape, ComponentType<IWandTipProps>> = {
  crystal: CrystalTip,
  shard: ShardTip,
  orb: OrbTip,
  feather: FeatherTip,
  pebble: PebbleTip,
  bud: BudTip,
};

/** The wand's tip, by its look's shape. */
export default function WandTip({ look }: IWandTipProps): ReactElement {
  const Tip = WAND_TIP_MODELS[look.tip];
  return <Tip look={look} />;
}
