"use client";

import { useEffect, useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Color, Mesh, MeshStandardMaterial, type BufferGeometry } from "three";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";
import type { BodyType, IPlayerModelShape } from "@lorahworld/common/player";
import { createTorsoRings, type TorsoRing } from "./body/torso-profile";
import { createTorsoSectionGeometry } from "./body/torso-geometry";

extend({ Mesh, MeshStandardMaterial });

export interface TorsoProps {
  skinColor: string;
  /** What the torso piece is painted, or null for a bare (skin) torso. */
  shirtColor: string | null;
  /** What the legs piece paints the hips, or null for bare. */
  pantsColor: string | null;
  bodyScale: number;
  bodyType: BodyType;
}

/** Where the trousers' waistband sits, as a share of the torso's length. */
const WAISTBAND_HEIGHT: number = 0.3;
const BELT_HALF_HEIGHT: number = 0.028;
const BELT_INFLATE: number = 0.012;
/** How far a shirt's hem hangs over the waistband. */
const SHIRT_OVERHANG: number = 0.03;
const SHIRT_INFLATE: number = 0.008;

/** A belt a shade darker than the trousers it holds up. */
function beltColor(pantsColor: string): string {
  return `#${new Color(pantsColor).multiplyScalar(0.55).getHexString()}`;
}

interface TorsoGeometries {
  readonly hips: BufferGeometry;
  readonly belt: BufferGeometry;
  readonly chest: BufferGeometry;
}

/**
 * The torso, positioned relative to the torso bottom (hip centre), the
 * origin of the animated `torso` group this is rendered inside: one smooth
 * body lofted through the rig's torso profile (see `body/torso-profile.ts`)
 * — hips, waist, chest or bust, shoulders sloping to the neck — drawn as
 * trousers from the crotch to the waistband, a belt, and the shirt above,
 * its hem hanging over the belt.
 */
function Torso({
  bodyScale,
  bodyType,
  skinColor,
  shirtColor: wornShirtColor,
  pantsColor: wornPantsColor,
}: TorsoProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();
  const shirtColor: string = wornShirtColor ?? skinColor;
  const pantsColor: string = wornPantsColor ?? skinColor;

  const rig = jointPositions.rig;
  const length: number = jointPositions.torsoTop.y - jointPositions.torsoBottom.y;
  const profile = rig.torso.profile[bodyType];
  const shoulderX: number = jointPositions.shoulderRight.x;
  const neckRadius: number = rig.neck.radius[bodyType];

  const geometries: TorsoGeometries = useMemo(() => {
    const rings: TorsoRing[] = createTorsoRings({
      length,
      hips: profile.hips,
      waist: profile.waist,
      chest: profile.chest,
      depth: profile.depth,
      bust: profile.bust,
      shoulderWidth: profile.shoulderWidth,
      shoulderSquareness: profile.shoulderSquareness,
      seat: profile.seat,
      shoulderX,
      shoulderDrop: rig.joints.shoulderDistanceBelowTorsoTop,
      neckRadius,
      thighRadius: rig.legs.thigh.top,
      hipJointX: jointPositions.hipRight.x,
    });
    const bottom: number = rings[0]!.y;
    const top: number = rings[rings.length - 1]!.y;
    const waistband: number = length * WAISTBAND_HEIGHT;
    return {
      hips: createTorsoSectionGeometry(rings, bottom, waistband + BELT_HALF_HEIGHT, {
        capBottom: true,
        rows: 12,
      }),
      belt: createTorsoSectionGeometry(
        rings,
        waistband - BELT_HALF_HEIGHT,
        waistband + BELT_HALF_HEIGHT,
        { inflate: BELT_INFLATE, rows: 2, capTop: true },
      ),
      chest: createTorsoSectionGeometry(rings, waistband - SHIRT_OVERHANG, top, {
        inflate: SHIRT_INFLATE,
        capTop: true,
        rows: 24,
      }),
    };
  }, [length, profile, shoulderX, neckRadius, rig, jointPositions]);

  useEffect(
    () => () => {
      geometries.hips.dispose();
      geometries.belt.dispose();
      geometries.chest.dispose();
    },
    [geometries],
  );

  return (
    <group scale={[bodyScale, 1, bodyScale]}>
      <mesh geometry={geometries.hips} dispose={null}>
        <meshStandardMaterial color={pantsColor} />
      </mesh>
      {wornPantsColor !== null && (
        <mesh geometry={geometries.belt} dispose={null}>
          <meshStandardMaterial color={beltColor(wornPantsColor)} roughness={0.5} />
        </mesh>
      )}
      <mesh geometry={geometries.chest} dispose={null}>
        <meshStandardMaterial color={shirtColor} />
      </mesh>
    </group>
  );
}

export default Torso;
