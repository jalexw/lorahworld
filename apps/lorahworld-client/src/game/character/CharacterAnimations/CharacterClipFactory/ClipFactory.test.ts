import { describe, expect, test } from "bun:test";
import idle from "@/game/character/CharacterAnimations/clips/idle";
import walking from "@/game/character/CharacterAnimations/clips/walking";

import CharacterClipFactory from "./CharacterClipFactory";

const VERBOSE: boolean = true;

describe("ClipFactory", () => {
  test("can create 'idle' clip with no motion", () => {
    const idleClip = CharacterClipFactory.createClip(idle);
    if (VERBOSE) {
      console.log(idleClip);
    }
    expect(idleClip.tracks).toBeArray();
  });

  test("can create 'idle' track with no motion", () => {
    const walkingClip = CharacterClipFactory.createClip(walking);
    if (VERBOSE) {
      console.log(walkingClip)
    }
    expect(walkingClip.tracks).toBeArray();
  });
})
