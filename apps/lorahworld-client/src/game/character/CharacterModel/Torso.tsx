"use client";

import { useEffect, useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Color, Mesh, MeshStandardMaterial, type BufferGeometry } from "three";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";
import type { BodyType, IPlayerModelShape } from "@lorahworld/common/player";
import type { IWearablePattern } from "@lorahworld/common/Equipment";
import type { Neckline } from "@/game/equipment/torso-wear-styles";
import FabricMaterial from "@/game/equipment/fabric/FabricMaterial";
import { getNecklineMaxDepth, necklineDepthAt } from "./body/neckline";
import {
  createTorsoRings,
  createTorsoShapeInput,
  type TorsoRing,
} from "./body/torso-profile";
import { createTorsoSectionGeometry } from "./body/torso-geometry";

extend({ Mesh, MeshStandardMaterial });

export interface TorsoProps {
  skinColor: string;
  /** What the torso piece is painted, or null for a bare (skin) torso. */
  shirtColor: string | null;
  /** A print on the torso piece's cloth. */
  shirtPattern?: IWearablePattern | null;
  /** A bodice cut lower than the neck: the chest's skin shows above it. */
  neckline?: Neckline | null;
  /** What the legs piece paints the hips, or null for bare. */
  pantsColor: string | null;
  /** A dress over the legs piece hides its belt. */
  beltHidden?: boolean;
  bodyScale: number;
  bodyType: BodyType;
}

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
  /** The bare chest above a neckline, under the bodice (null without one). */
  readonly decolletage: BufferGeometry | null;
}

/** How far below the deepest of a neckline the bare chest under the bodice reaches. */
const DECOLLETAGE_OVERLAP: number = 0.04;

/**
 * The torso, positioned relative to the torso bottom (hip centre), the
 * origin of the animated `torso` group this is rendered inside: one smooth
 * body lofted through the rig's torso profile (see `body/torso-profile.ts`)
 * — hips, waist, chest or bust, shoulders sloping to the neck — drawn as
 * trousers from the crotch to the waistband, a belt, and the shirt above,
 * its hem hanging over the belt — or, under a bodice cut to a neckline,
 * bare skin above the bodice's edge.
 */
function Torso({
  bodyScale,
  bodyType,
  skinColor,
  shirtColor: wornShirtColor,
  shirtPattern = null,
  pantsColor: wornPantsColor,
  beltHidden = false,
  neckline = null,
}: TorsoProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();
  const shirtColor: string = wornShirtColor ?? skinColor;
  const pantsColor: string = wornPantsColor ?? skinColor;

  const length: number = jointPositions.torsoTop.y - jointPositions.torsoBottom.y;
  const profile = jointPositions.rig.torso.profile[bodyType];

  // A neckline only cuts a worn bodice
  const cut: Neckline | null = wornShirtColor !== null ? neckline : null;
  const geometries: TorsoGeometries = useMemo(() => {
    const rings: TorsoRing[] = createTorsoRings(
      createTorsoShapeInput(jointPositions, bodyType),
    );
    const bottom: number = rings[0]!.y;
    const top: number = rings[rings.length - 1]!.y;
    // (the profile's share of the torso's length above the hip joints)
    const waistband: number = length * profile.waistband;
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
        capTop: !cut,
        rows: 24,
        topAt: cut ? (angle: number): number => top - necklineDepthAt(cut, angle) : undefined,
      }),
      decolletage: cut
        ? createTorsoSectionGeometry(rings, top - getNecklineMaxDepth(cut) - DECOLLETAGE_OVERLAP, top, {
            capTop: true,
            rows: 6,
          })
        : null,
    };
  }, [length, profile, bodyType, jointPositions, cut]);

  useEffect(
    () => () => {
      geometries.hips.dispose();
      geometries.belt.dispose();
      geometries.chest.dispose();
      geometries.decolletage?.dispose();
    },
    [geometries],
  );

  return (
    <group scale={[bodyScale, 1, bodyScale]}>
      <mesh geometry={geometries.hips} dispose={null}>
        <meshStandardMaterial color={pantsColor} />
      </mesh>
      {wornPantsColor !== null && !beltHidden && (
        <mesh geometry={geometries.belt} dispose={null}>
          <meshStandardMaterial color={beltColor(wornPantsColor)} roughness={0.5} />
        </mesh>
      )}
      <mesh geometry={geometries.chest} dispose={null}>
        <FabricMaterial color={shirtColor} pattern={wornShirtColor !== null ? shirtPattern : null} />
      </mesh>
      {geometries.decolletage && (
        <mesh geometry={geometries.decolletage} dispose={null}>
          <meshStandardMaterial color={skinColor} />
        </mesh>
      )}
    </group>
  );
}

export default Torso;
