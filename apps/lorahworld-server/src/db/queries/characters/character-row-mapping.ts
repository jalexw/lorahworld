import { createCharacterSchema, type Character } from "@lorahworld/common/player";
import { z } from "zod";

const characterSchema = createCharacterSchema(z);

export interface ISelectedCharacterRow {
  id: string;
  owner_uid: string;
  name: string;
  appearance: unknown;
}

/** Validate a characters table row into the shared Character shape. */
export function characterFromRow(row: ISelectedCharacterRow): Character {
  // node-postgres parses jsonb columns to objects, but accept raw JSON strings
  // too in case the driver is configured differently.
  const rawAppearance: unknown =
    typeof row.appearance === "string"
      ? JSON.parse(row.appearance)
      : row.appearance;
  const parsed = characterSchema.safeParse({
    character_id: row.id,
    owner_uid: row.owner_uid,
    name: row.name,
    appearance: rawAppearance,
  });
  if (!parsed.success) {
    throw new TypeError(`Invalid character stored in row '${row.id}'!`, {
      cause: parsed.error,
    });
  }
  return parsed.data;
}

export default characterFromRow;
