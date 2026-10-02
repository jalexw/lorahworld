
export const characterBodyParts = [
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
  'glasses',
  'armLeft',
  'armRight',
  'lowerArmLeft',
  'lowerArmRight',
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
