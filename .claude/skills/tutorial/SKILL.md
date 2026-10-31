---
name: tutorial
description: Lorahworld's tutorial world — the shared Tutorial Vale every character new to a game server starts in while the server's TUTORIAL_WORLD setting is enabled; its reserved world id and fixed row settings; characters' tutorial status (pending / completed / skipped, `characters.tutorial`) and the WorldManager's join routing; finishing it through the rift out to the default world (for good, with the character's state wiped for a fresh start) and every guard that keeps anyone from going back (admin swaps, portals, world creation, deletion regenerating it); the hand-drawn vale map and its layout (ledges, gravel paths, fences, trees, crafting stations) built by the shared layout terrain generator; the tutorial step registry (walk, jump, arm, fight, rift — reach / defeat / rift goals, grants, completion lines, keyboard and touch wording); the per-player progress in the game state and the persisted character state; the training yard's stationary training dummies and kill credit; the rift that only takes a player whose training is done; the `tutorialStatus` event; and the client's tutorial panel. Use when the user mentions the tutorial, the tutorial world or vale, onboarding new players or new characters, first-time players, TUTORIAL_WORLD, training dummies, the training yard, the armoury kit, tutorial steps or hints, skipping the tutorial, or a player's stats or inventory being reset on leaving it.
---

# The tutorial world

One shared world, `tutorial` ("Tutorial Vale"), that a character new to the
server starts in. It teaches the basics a stretch at a time and ends in a
rift to the server's default world. Stepping through the rift is final:
the character lands in the default world **afresh** (everything carried or
learned in the tutorial stays behind) and nothing ever sends anyone back.
Shared code: `packages/lorahworld-common/src/Tutorial/`
(`@lorahworld/common/Tutorial`) and `GameState/simulation/tutorial/`.

## The setting and the world row

- `TUTORIAL_WORLD` (`enabled` | `disabled`; `Tutorial/tutorial-setting.ts`)
  is read by the server's `utils/config.ts` (`resolveTutorialSetting`):
  unset it is `enabled`, or `disabled` when `DEFAULT_WORLD_ID` names a test
  world fixture (e2e harnesses want players in the fixture). Server-only
  (`tutorial_world`, stripped by `toPublicServerConfig`). `DEFAULT_WORLD_ID`
  may not be `tutorial`. The PR screenshot workflow sets it `disabled`.
- `Tutorial/tutorial-world.ts`: `TUTORIAL_WORLD_ID` (reserved — `createWorld`
  refuses it), `TUTORIAL_WORLD_NAME`, `TUTORIAL_TERRAIN_GENERATOR_ID`
  (`tutorial_v1`) and `TUTORIAL_WORLD_ROW_SETTINGS` (overworld sky,
  `no-mobs` — the dummies are posted by the tutorial itself —, `never`
  despawning, `keep_all`, no rifts, building disabled so the walls stand).
  The ids live in the import-free `tutorial-ids.ts` so the terrain generator
  registry can reach the generator without a load-order cycle.
- `main.ts` ensures the row (`tutorial/tutorial-world-row.ts`) while the
  tutorial is enabled, and hands the `WorldManager` its policy
  (`{ world_id, enabled }`) either way. `WorldDeletionController` re-creates
  the world after an admin deletes it (while enabled), like the default
  world, sending its trainees back in.

## Who goes in, and leaving it (server)

`characters.tutorial` (migration `00025`, `'pending'` by default; rows that
already had a `character_states` row were marked `'skipped'`) is the
character's status (`Tutorial/character-tutorial-status.ts`), read through
`ICharacterStore.getTutorialStatus` and changed only by `finishTutorial`
(`db/queries/characters/finishCharacterTutorial.ts`: in one transaction,
`pending` → `completed` | `skipped` and the `character_states` row deleted).

`WorldManager.join` routes by the pure `world/tutorial-join-route.ts`
(`resolveTutorialJoinRoute`), after awaiting the departed player's save:

| Status | Pending swap | Tutorial | Goes to | Finishes |
| --- | --- | --- | --- | --- |
| completed / skipped | any | any | the swap's world or the default world | — |
| pending | the tutorial's rift out (`completes_tutorial`) | any | the default world | `completed` |
| pending | any other (an admin `/world`) | any | the swap's world | `skipped` |
| pending | none | enabled | the tutorial world | — |
| pending | none | disabled | the default world | `skipped` |

Finishing wipes the state, so the worker is told `persisted_state: null`
(a fresh join: empty pockets, base stats, untrained skills, the starter
outfit). A failed finish refuses the join rather than letting tutorial gear
through; and a character done with the tutorial whose row still names the
tutorial world (a save that landed late) joins fresh too.

**No way back:** `initiateWorldSwap` refuses the tutorial world as a
destination; `WorldSwapController` refuses an admin `swapWorld` into it and
portal placement to it, and drops a portal contact naming it
(`TUTORIAL_WORLD_CLOSED_REASON`). A portal contact *from* the tutorial world
initiates the swap with `completes_tutorial` and
`TUTORIAL_FINISHED_SWAP_REASON`.

## The vale (map, layout, generator)

- `Tutorial/tutorial-map.ts`: `TUTORIAL_MAP` (40 × 30, exactly 4 × 3 chunks)
  and `TUTORIAL_MAP_LEGEND` — `#` wall, `.` grass, `S` arrival, `E` the rift,
  `c` brazier, `d` dummy post, `=` gravel path, `1` / `2` ledges one / two
  blocks high, `f` oak fence, `*` flower, `t` oak tree, `w` workbench, `a`
  alchemy table — and `TUTORIAL_AREAS` (`glade_exit`, `ledge_top`,
  `armoury`: the rectangles `reach` steps send players to).
- `Tutorial/tutorial-layout.ts`: `parseTutorialMap` → `ITutorialLayout`, an
  `IDungeonLayout` (walls, entry, exit, the dummies as its `monsters`,
  braziers, features: the gravel paths as 1×1 ground patches; the ledges as
  stacks of earth blocks, a `GRASS_BLOCK` on top (`DIRT` under it) — blocks
  rather than raised terrain because a terrain riser facing away from the
  sun renders near black, where a block's face is lit like the walls'; and
  fences, flowers, trees (`tutorial-tree.ts`) and stations as feature blocks
  laid on their tile's height) plus the areas. Strict like the dungeon parser.
  `getTutorialLayout()` caches it; `tutorialAreaAt` finds a tile's area.
- `Tutorial/tutorial-terrain-generator.ts`: the shared layout world builder
  `Dungeons/layout-terrain-generator.ts` (`createLayoutTerrainGenerator`,
  also what every dungeon generator is) with a grass floor, `MOSSY_STONE`
  walls `TUTORIAL_WALL_HEIGHT` (5) tall and a grass plateau beyond.
  Registered lazily, unlisted, in `Terrain/ChunkTerrainGenerator/registry.ts`.
- The course is one way: the ledges climb a block at a time (a jump each)
  and drop back down on the far side; the walls are too tall to climb from
  the top ledge. `Tutorial/Tutorial.test.ts` walks the map's tiles to hold
  it to that (every area is the only way on, nothing leads back).

## Steps (`Tutorial/steps/`)

A registry like every other: `TutorialStep.ts` (`tutorialStepIds`,
`ITutorialStepDefinition`: `title`, `instructions` — each line worded for
`keyboard` and `touch` —, `goal`, optional `grants` and
`completion_message`), one file per step, `registry.ts` (`TUTORIAL_STEPS` in
order, `getTutorialStepDefinition`, `tutorialStepIndex`,
`nextTutorialStepId`). Goals: `reach` an area, `defeat` a count of a mob
type, `rift` (the last step; finished by the server). Today: walk
(`glade_exit`), jump (`ledge_top`), arm (`armoury`, grants
`TUTORIAL_KIT` — sword, hunting bow, 16 arrows, fire staff, berries),
fight (`TUTORIAL_DUMMIES_TO_DEFEAT` training dummies), rift. Adding a step
is a file, an id and its place in the order (and, for `reach`, an area).
Check the client's key bindings before wording a hint.

## Simulation (`GameState/simulation/tutorial/`)

`state.tutorial` (`Tutorial/TutorialState.ts`) is set only in a world whose
generator is the tutorial's: the world worker passes
`tutorial: { exit_world_id: config.default_world_id }` to
`createDefaultGameState`. It holds each player's `TutorialProgress`
(`{ step_id, defeated }`), the posted dummies and their respawn ticks, and
the rift reminder ticks. `simulate.ts` runs `advanceTutorial` after the
dungeon steps:

- `tutorial-dummies.ts` — a `training_dummy` on every post once a player is
  in and its chunk is streamed (tagged `tutorial_spawn_id`, facing south),
  stood back up `TUTORIAL_DUMMY_RESPAWN_SECONDS` after it is knocked down,
  whatever the world's mob spawning setting.
- `tutorial-rift.ts` — the dungeons' rift arch (`placeDungeonGate`,
  ephemeral) on the exit tile, leading to `exit_world_id`.
- `tutorial-steps.ts` — `advancePlayerTutorial` (players taking part only:
  a spectator flying over the course walks none of it): a `reach` step finishes
  when the player stands in its area — or in a later `reach` step's area
  with nothing but `reach` steps between (a resumed player) —, a `defeat`
  step when its count is met; a finished step tops up its grants (only what
  the player lacks), says its completion line and moves on.
  `creditTutorialDefeat` counts a dummy's killing blow (the builder's
  `onMobKilled`, which now gets the blow's `source`) toward its killer's
  step.
- `tutorial-rift-access.ts` — `mayLeaveThroughTutorialRift`:
  `detectPortalContacts` skips a player in the tutorial whose step is not
  the rift; `advanceTutorial` reminds them every
  `TUTORIAL_RIFT_REMINDER_SECONDS`.
- `tutorial-players.ts` — the builder's join starts (or resumes, from
  `PersistedCharacterState.tutorial`) a player's progress; leave snapshots
  and forgets it. Joins and respawns land on the glade's arrival tiles
  (`generateSpawnLocationForWorld`).

The training dummy (`Combat/training-dummy-mob-type.ts`) is passive,
`stationary` (no wander, flee or knockback — `knockMobBack` checks it),
harmless, lootless and never a random spawn.

## Wire and client

`tutorialStatus` (`SocketEvents/AnnounceTutorialStatusEvent.ts`: world,
`step_id`, `defeated`) goes to the player's own room only: on arrival with
the greeting (`game-loop/broadcast-tutorial.ts`, `TUTORIAL_GREETING`) and
whenever their place changes; tutorial chat lines are `serverMessage`s.
The tick drains `drainTutorialLog()` after both the inputs and the
simulation. Client: `useHandleTutorialStatusEvent` →
`stores/useTutorialStatusStore.ts` (cleared with the world-scoped stores, so
the rift out takes the panel down) → `game/hud/tutorial/TutorialPanel.tsx`,
top centre (below the touch menu row on touch screens), worded by the pure
`tutorial-status.ts` (`describeTutorialStatus`). `GameModeBadge` sits lower
while it shows. The dummy's model is `game/world/mobs/TrainingDummyModel.tsx`;
the wiki's mobs page files it under "Training".

## Tests

Common `Tutorial/Tutorial.test.ts` (map, one-way course, steps, generator),
`Tutorial/tutorial-course-physics.test.ts` (the ledges and walls walked with
the shared movement physics: jumped up, never walked up, never climbed back)
and `GameState/Tutorial.test.ts` (steps, kit, dummies, credit, rift,
persistence; builder in `tests/tutorial-test-world.ts`); server
`world/WorldManager.test.ts` ("WorldManager and the tutorial"),
`world/WorldSwapController.test.ts`, `game-loop/GameTickTutorial.test.ts`,
`utils/config.test.ts`, the creation / deletion controller tests; client
`game/hud/tutorial/tutorial-status.test.ts`.
