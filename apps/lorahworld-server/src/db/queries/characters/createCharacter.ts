import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { NewCharactersTableRow } from "@/db/tables/characters";
import {
  createCharacterSchema,
  type Character,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import { z } from "zod";

const characterSchema = createCharacterSchema(z);

/** Thrown when the requested character name is already taken. */
export class CharacterNameTakenError extends Error {
  public constructor(name: string) {
    super(`Character name '${name}' is already taken!`);
    this.name = "CharacterNameTakenError";
  }
}

/** Best-effort detection of a Postgres unique-constraint violation (23505). */
function isUniqueViolation(e: unknown): boolean {
  if (typeof e !== "object" || !e) {
    return false;
  }
  if ("code" in e && (e as { code: unknown }).code === "23505") {
    return true;
  }
  if ("cause" in e) {
    return isUniqueViolation((e as { cause: unknown }).cause);
  }
  return false;
}

export interface ICreateCharacterOpts {
  owner_uid: string;
  name: string;
  appearance: PlayerAppearanceDefinition;
}

/**
 * Create a new character owned by the given user. Throws
 * CharacterNameTakenError when the (globally unique) name is already in use.
 */
export default async function createCharacter(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  opts: ICreateCharacterOpts,
): Promise<Character> {
  const character: Character = {
    character_id: crypto.randomUUID(),
    owner_uid: opts.owner_uid,
    name: opts.name,
    appearance: opts.appearance,
  };
  const parsed = characterSchema.safeParse(character);
  if (!parsed.success) {
    throw new TypeError("Invalid character definition to create!", {
      cause: parsed.error,
    });
  }

  const newRow: NewCharactersTableRow = {
    id: parsed.data.character_id,
    owner_uid: parsed.data.owner_uid,
    name: parsed.data.name,
    appearance: JSON.stringify(parsed.data.appearance),
  };
  try {
    await db.insertInto("characters").values(newRow).execute();
  } catch (e: unknown) {
    if (isUniqueViolation(e)) {
      throw new CharacterNameTakenError(opts.name);
    }
    throw e;
  }
  return parsed.data;
}
