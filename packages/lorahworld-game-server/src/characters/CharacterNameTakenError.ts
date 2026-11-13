/** Thrown by a character store when the requested character name is already taken. */
export class CharacterNameTakenError extends Error {
  public constructor(name: string) {
    super(`Character name '${name}' is already taken!`);
    this.name = "CharacterNameTakenError";
  }
}

export default CharacterNameTakenError;
