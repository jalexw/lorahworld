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
import Shoe from "./Shoe";
import Leg from "./Leg";
import Arm from "./Arm";

export interface CharacterModelProps {
  ref: RefObject<Group | null>;
  config: PlayerAppearanceDefinition;
  animation?: string; // Now accepts any string for extensibility
}

function CharacterModel({ config, animation }: CharacterModelProps) {
  const debug: boolean = useDebug();

  if (debug) {
    console.log("[Character] render(", config, ")");
  }

  // Character sizes
  const headScale: number = config.headScale ?? 1;
  const bodyScale: number = config.bodyScale ?? 1;
  const eyeSize: number = config.eyeSize ?? 1;

  // Skin & body
  const skinColor: string =
    config.skinColor ?? DefaultCharacterAppearance.skinColor;
  const eyeColor: string =
    config.eyeColor ?? DefaultCharacterAppearance.eyeColor;
  const eyeType: EyeType = config.eyeType ?? DefaultCharacterAppearance.eyeType;

  // Hair styles
  const hairStyle: HairStyle =
    config.hairStyle ?? DefaultCharacterAppearance.hairStyle;
  const hairColor: string =
    config.hairColor ?? DefaultCharacterAppearance.hairColor;

  // Outfit Styles
  const pantsColor: string =
    config.pantsColor ?? DefaultCharacterAppearance.pantsColor;
  const shoeColor: string =
    config.shoeColor ?? DefaultCharacterAppearance.shoeColor;
  const shirtColor: string =
    config.shirtColor ?? DefaultCharacterAppearance.shirtColor;

  // Create all the refs needed for animation
  const characterRef = useRef<Group>(null);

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
      <Leg pantsColor={pantsColor} name={BodyParts.legLeft} />

      {/* Right Leg */}
      <Leg pantsColor={pantsColor} name={BodyParts.legRight} />

      <Shoe shoeColor={shoeColor} name={BodyParts.footLeft} />
      <Shoe shoeColor={shoeColor} name={BodyParts.footRight} />
    </group>
  );
}

export default CharacterModel;
