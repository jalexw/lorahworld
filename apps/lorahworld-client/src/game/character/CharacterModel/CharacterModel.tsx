"use client";

import { type RefObject, useRef } from "react";
import type { Group } from "three";
import type {
  EyeType,
  HairStyle,
  PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import BodyParts from "./CharacterBodyPartEnum";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import useDebug from "@/hooks/useDebug";

import Torso from "./Torso";
import Head from "./Head";
// import Shoe from "./Shoe";
import Leg from "./Leg";
import Arm from "./Arm";

export interface CharacterModelProps {
  ref: RefObject<Group | null>;
  appearance: PlayerAppearanceDefinition;
}

function CharacterModel({ appearance, ref }: CharacterModelProps) {
  const debug: boolean = useDebug();
  const characterRef = ref;

  if (debug) {
    console.log("[Character] render(", appearance, ")");
  }

  // Character sizes
  const headScale: number = appearance.headScale ?? 1;
  const bodyScale: number = appearance.bodyScale ?? 1;
  const eyeSize: number = appearance.eyeSize ?? 1;

  // Skin & body
  const skinColor: string =
    appearance.skinColor ?? DefaultCharacterAppearance.skinColor;
  const eyeColor: string =
    appearance.eyeColor ?? DefaultCharacterAppearance.eyeColor;
  const eyeType: EyeType =
    appearance.eyeType ?? DefaultCharacterAppearance.eyeType;

  // Hair styles
  const hairStyle: HairStyle =
    appearance.hairStyle ?? DefaultCharacterAppearance.hairStyle;
  const hairColor: string =
    appearance.hairColor ?? DefaultCharacterAppearance.hairColor;

  // Outfit Styles
  const pantsColor: string =
    appearance.pantsColor ?? DefaultCharacterAppearance.pantsColor;
  const shoeColor: string =
    appearance.shoeColor ?? DefaultCharacterAppearance.shoeColor;
  const shirtColor: string =
    appearance.shirtColor ?? DefaultCharacterAppearance.shirtColor;

  return (
    <group ref={characterRef}>
      {/* Torso */}
      <Torso shirtColor={shirtColor} bodyScale={bodyScale} />

      {/* Head */}
      <Head
        skinColor={skinColor}
        headScale={headScale}
        eyeColor={eyeColor}
        eyeType={eyeType}
        eyeSize={eyeSize}
        hairStyle={hairStyle}
        hairColor={hairColor}
      />

      {/* Left Arm */}
      <Arm skinColor={skinColor} name={BodyParts.armLeft} />

      {/* Right Arm */}
      <Arm skinColor={skinColor} name={BodyParts.armRight} />

      {/* Left Leg */}
      <Leg
        pantsColor={pantsColor}
        shoeColor={shoeColor}
        name={BodyParts.legLeft}
      />

      {/* Right Leg */}
      <Leg
        pantsColor={pantsColor}
        shoeColor={shoeColor}
        name={BodyParts.legRight}
      />
    </group>
  );
}

export default CharacterModel;
