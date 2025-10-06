"use client";

import { AnimationMixer, type Group } from "three";

export class CharacterAnimationMixer extends AnimationMixer {
  public constructor(characterModel: Group) {
    super(characterModel);
  }
}

export default CharacterAnimationMixer;
