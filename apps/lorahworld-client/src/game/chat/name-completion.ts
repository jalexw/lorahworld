// name-completion.ts
//
// Tab in the chat input completes a player's name (pure): the end of what
// is typed — from any word on, since character names can have spaces in
// them — is matched against the names online, any case, and replaced by
// the first match and a space; Tab again straight after cycles to the next
// match. `/msg sir w` + Tab → `/msg Sir Wren `.

export interface INameCompletion {
  /** The input as it was before the first Tab. */
  original: string;
  /** Where the completed name starts in `original`. */
  start: number;
  /** The names it can complete to, in order. */
  candidates: readonly string[];
  /** The one in use now. */
  index: number;
  /** The input as this completion left it. */
  completed: string;
}

function fill(original: string, start: number, name: string): string {
  return `${original.slice(0, start)}${name} `;
}

/** Where a name could start: the input's start and after every space. */
function wordStarts(value: string): number[] {
  const starts: number[] = [0];
  for (let i = 0; i < value.length; i++) {
    if (value[i] === " " && i + 1 < value.length && value[i + 1] !== " ") {
      starts.push(i + 1);
    }
  }
  return starts;
}

/**
 * Complete the name at the end of `value`, or cycle on from `previous` when
 * the input is still what it left. Null when no online name fits.
 */
export function completePlayerName(
  value: string,
  names: readonly string[],
  previous: INameCompletion | null,
): INameCompletion | null {
  if (previous && previous.completed === value && previous.candidates.length > 1) {
    const index: number = (previous.index + 1) % previous.candidates.length;
    return {
      ...previous,
      index,
      completed: fill(previous.original, previous.start, previous.candidates[index]!),
    };
  }
  const unique: string[] = [...new Set(names)].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" }),
  );
  // The longest stretch that starts a name wins ("sir w" over "w")
  for (const start of wordStarts(value)) {
    const typed: string = value.slice(start).toLowerCase();
    if (!typed.trim()) {
      continue;
    }
    const candidates: string[] = unique.filter((name) => name.toLowerCase().startsWith(typed));
    if (candidates.length > 0) {
      return {
        original: value,
        start,
        candidates,
        index: 0,
        completed: fill(value, start, candidates[0]!),
      };
    }
  }
  return null;
}
