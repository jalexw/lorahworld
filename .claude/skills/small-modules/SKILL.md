---
name: small-modules
description: Lorahworld's file-size and modularity rule — aim to keep every source file under about 200 lines, split big modules into a folder of focused sub-modules behind a barrel, and write logic as standalone, repeatable, testable functions (pure data in, data out, injectable randomness/time, registries of small entries). Use when creating a file, when a file you are editing is growing past ~200 lines, when the user mentions file size, splitting a module, a barrel/index file, sub-modules, maintainability, or making logic testable, and when deciding where new logic should live.
---

# Small, focused modules

Aim to keep every source file under **about 200 lines**. It is a target, not
a hard cap: a file of pure data (a registry table, a keyframe list, a test
with many cases) may run longer, and a split that scatters one idea across
files is worse than one file of 250 lines. But when a file passes ~200 lines
because it does more than one thing, split it.

## Why

Small files are easier to read in one sitting, review in one diff, and test
in isolation. They keep imports honest (a module that needs eight things from
its neighbour is really two modules), and they make the Claude Code context
cheap: a 150-line file can be read whole, a 900-line one cannot.

## How to split a big module

1. **Find the seams.** Group the file's top-level declarations by what they
   are about. Typical seams: a type/interface plus its helpers; a set of
   constants; each entry of a registry; the pure math; the React component
   that renders the result.
2. **Make a folder named after the module** and give each group its own
   file: `hair-geometry.ts` → `hair-geometry/{head-space,hairline,
   solid-sheet,shell,skirt,strands,tail,merge}.ts`. Shared pieces several
   siblings need go in a `shared.ts` (or a well-named file), never copied.
3. **Turn the original file into a barrel** that only re-exports, so every
   existing import path keeps working and the public surface is listed in
   one place (`export { x } from "./folder/x"`, `export type { … }`).
4. **One registry entry per file.** For registries (hair styles, eye styles,
   items, spells, mobs, sound effects…) each entry lives in its own module
   exporting one definition; a `registry.ts` assembles the `Record` keyed by
   the shared id list, so an unhandled id is a type error, and the barrel
   re-exports the record, the lookup and the entries.
5. **Re-run the tests and typecheck.** A split must be behaviour-neutral;
   the barrel keeps the tests' imports unchanged.

The hair styles are the worked example:
`game/character/CharacterModel/hair-style-registry.ts` (barrel) →
`hair-styles/HairStyleDefinition.ts`, `hair-styles/shared.ts`, one file per
style, `hair-styles/registry.ts`; and `hair-geometry.ts` (barrel) →
`hair-geometry/*`.

## Standalone, repeatable, testable logic

- **Pure functions first.** Game logic, geometry, formatting, and parsing take
  their inputs as arguments and return results; they do not read stores,
  the DOM, the clock, or module-level mutable state. React components and
  hooks are thin wrappers that feed a pure function and render its result.
- **Inject the non-determinism.** Randomness, time, and ids arrive as
  parameters with sensible defaults (`random: () => number = Math.random`,
  `now: number = Date.now()`), so a test can pass a fixed sequence and get
  the same answer every run (`lib/randomCharacterAppearance.ts`).
- **Data over branches.** Prefer a table or registry entry to a `switch`;
  the code that walks the table is written once and tested once.
- **Memoize at the edge, not in the logic.** Expensive shared results (a
  style's merged geometry) are cached by a small wrapper around a pure
  builder, so the builder itself stays testable.
- **A test beside every logic module.** `foo.ts` has `foo.test.ts` next to
  it running under `bun test` with no DOM or WebGL; if a module cannot be
  tested that way, the untestable part (rendering, sockets, storage) should
  be split out so the rest can be.
- **Name the file after the one thing it exports**, and give it a default
  export when it exports one thing.

## When not to split

- A file that is long only because it is *data* (an item table, animation
  keyframes, a long fixture) and reads top to bottom.
- A test file: split by behaviour when it gets unwieldy, but a long
  `describe` of one module is fine.
- When the pieces would each need most of the others' internals: that is one
  module, and the fix is to simplify it, not to scatter it.
