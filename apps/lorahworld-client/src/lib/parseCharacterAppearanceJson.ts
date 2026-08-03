import playerAppearanceDefinitionSchema, {
  type PlayerAppearanceDefinition,
} from "@/lib/PlayerAppearanceDefinition";

export type ParseCharacterAppearanceJsonResult =
  | { success: true; appearance: PlayerAppearanceDefinition }
  | { success: false; error: string };

/**
 * Parse the contents of an uploaded character appearance JSON file (as
 * produced by the character editor's "Export JSON" button).
 *
 * Returns a human-readable error message instead of throwing, so the caller
 * can surface it in a toast.
 */
export function parseCharacterAppearanceJson(
  fileContents: string,
): ParseCharacterAppearanceJsonResult {
  let json: unknown;
  try {
    json = JSON.parse(fileContents);
  } catch (e: unknown) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "File is not valid JSON!",
    };
  }

  const parsed = playerAppearanceDefinitionSchema.safeParse(json);
  if (!parsed.success) {
    // Only the first issue is shown: the toast has room for one line, and
    // fixing the first problem surfaces the next one on the retry.
    const [issue] = parsed.error.issues;
    const path: string = issue?.path.join(".") ?? "";
    return {
      success: false,
      error: issue
        ? `${path ? `'${path}': ` : ""}${issue.message}`
        : "Not a valid character appearance definition!",
    };
  }

  return { success: true, appearance: parsed.data };
}

export default parseCharacterAppearanceJson;
