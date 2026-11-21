"use client";

import { useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Group } from "three";
import type { WearableModelProps } from "../../WearableModelProps";
import BowModel from "../bow/BowModel";
import { HAIR_BOW, hairBowSeat } from "./accessory-placements";

extend({ Group });

/** A big satin bow at the back of the head (dyed, or printed: the polka-dot bow). */
export default function HairBowModel({ color, pattern, hairStyle }: WearableModelProps): ReactElement {
  const seat = useMemo(() => hairBowSeat(hairStyle), [hairStyle]);
  return (
    <group position={seat.position} quaternion={seat.quaternion}>
      <BowModel shape={HAIR_BOW} color={color} pattern={pattern} />
    </group>
  );
}
