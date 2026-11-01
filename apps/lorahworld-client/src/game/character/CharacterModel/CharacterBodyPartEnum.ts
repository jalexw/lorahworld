
export const characterBodyParts = [
  // The whole body — torso and legs — pivoting on the ground under the
  // hips: a strike that spins round (a whirlwind) or leaves the ground (a
  // leap) moves it; every other clip leaves it at rest
  'body',
  'torso',
  'head',
  'neck',
  'face',
  'eyes',
  'eyeLeft',
  'eyeRight',
  'eyePupilLeft',
  'eyePupilRight',
  'hair',
  'ears',
  'glasses',
  'armLeft',
  'armRight',
  'lowerArmLeft',
  'lowerArmRight',
  // The wrists, pivoting at the hands: a strike clip angles the held
  // weapon with the right one (the movement clips leave them at rest)
  'handLeft',
  'handRight',
  "legLeft",
  "legRight",
  "lowerLegLeft",
  "lowerLegRight",
  "footLeft",
  "footRight"
] as const satisfies readonly string[];

export type CharacterBodyPart = (typeof characterBodyParts)[number];

type ICharacterBodyPartEnum = {
  [p in CharacterBodyPart]: p
}

export const CharacterBodyPartEnum: ICharacterBodyPartEnum = Object.fromEntries(
  characterBodyParts.map(bodyPart => [bodyPart, bodyPart])
) satisfies Record<string, CharacterBodyPart> as ICharacterBodyPartEnum;

export { CharacterBodyPartEnum as BodyParts };

export default CharacterBodyPartEnum
