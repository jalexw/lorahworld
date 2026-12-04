---
name: tutorial
description: Lorahworld's tutorial world — the shared Tutorial Vale every character new to a game server starts in while the server's TUTORIAL_WORLD setting is enabled; its reserved world id and fixed row settings; characters' tutorial status (pending / completed / skipped, `characters.tutorial`) and the WorldManager's join routing; finishing it through the rift out to the default world (for good, with the character's state wiped for a fresh start) and every guard that keeps anyone from going back (admin swaps, portals, world creation, deletion regenerating it); the vale itself — a village in a deep valley on the smooth terrain (the valley's ground, road, pond and peaks, the village's prefabs — its fountain and market stalls, windmill, chapel, apiary, gazebo —, the lamp posts, the walled terrace and its steps, the training yard, the ring of crags on the rim that keeps everyone in) and its generator; the story it tells (the Demon King has woken; the new character walked out of a rift and is armed, trained and sent out to conquer him) and the vale's people who tell it (Wren, Elder Maren, Captain Brannoc, Ilsa the seer, Pip, Old Tobin — see `npcs-and-dialog`); the tutorial step registry (wake, elder, jump, arm, fight, seer, rift — talk / reach / defeat / rift goals, grants, completion lines, keyboard, touch and gamepad wording, the retired `walk` step); the per-player progress in the game state and the persisted character state; the training yard's stationary training dummies and kill credit; the rift that only takes a player whose training is done; the `tutorialStatus` event; and the client's tutorial panel. Use when the user mentions the tutorial, the tutorial world or vale, onboarding new players or new characters, first-time players, TUTORIAL_WORLD, training dummies, the training yard, the armoury kit, tutorial steps or hints, skipping the tutorial, or a player's stats or inventory being reset on leaving it.
---

# The tutorial world

One shared world, `tutorial` ("Tutorial Vale"), that a character new to the
server starts in. It teaches the basics a stretch at a time, told as the
opening of a story, and ends in a rift to the server's default world. Stepping through the rift is final:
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
  (`tutorial_v1`) and `TUTORIAL_WORLD_ROW_SETTINGS` (the `fair`
  atmosphere — the overworld's sky, only ever clear or partly cloudy, no
  dawn mist, so fog or rain never hides the way; an admin's `/weather fog`
  is refused there, and migration `00027` moved rows made before it —,
  `no-mobs` — the dummies are posted by the tutorial itself —, `never`
  despawning, `keep_all`, no rifts, building disabled so the walls stand,
  PvP disabled — migration 00028 turned it off in an existing row).
  The ids live in the import-free `tutorial-ids.ts` so the terrain generator
  registry can reach the generator without a load-order cycle.
- `create-game-server.ts` ensures the row (`tutorial/tutorial-world-row.ts`) while the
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

## The story and the vale's people

Hollowmere, a hidden vale ringed by crags. A rift flickered shut in its
meadow last night, and the new character woke there — though nothing but
the Demon King's monsters ever walks out of a rift. The Demon King
(Malzareth) woke this spring when the old heroes' seal broke; his rifts
tear open across the land. The seer's prophecy: one shall step out of a
rift unharmed, and through the rift return, and carry the light into the
Demon King's hall. So the vale arms and trains them and sends them out to
grow strong in the rifts' dungeons and, once they have conquered every one
of them, storm the Demon King's Castle (the `dungeons` skill's
`demon_castle`: a rift only leads there near a player who has cleared every
other dungeon — Ilsa says so).

Its people are NPCs (`npcs-and-dialog`), placed in
`valley/valley-npcs.ts` (`VALLEY_NPC_POSTS`: a cell and the column each
faces; the layout's `npcs` stand them on the ground, and
`createDefaultGameState` puts `tutorialNpcStates()` into a tutorial
world's `state.npcs` from the start):

| NPC | Where | Their part |
| --- | --- | --- |
| Wren, scout | beside the road at the arrival meadow, facing the entry cells | found you; sends you to the Elder (`wake`) |
| Elder Maren | the fountain's west side, facing the road in | the Demon King, the rifts, the prophecy; you swear to face him (`elder`) |
| Captain Brannoc | the terrace by the armoury's door, facing the steps | the Demon King's army; hands out the kit (`arm`), tops it up later |
| Ilsa, seer | beside the road before the rift | the world beyond, the castle, the fresh start; her blessing opens the rift (`seer`) |
| Pip, Old Tobin | the pond; the apiary | colour — Tobin gives honey once |

Each dialog's entries pick a node by the player's step, so everyone has
something fitting to say before, during and after their part.

## The vale (`Tutorial/valley/`, the generator, the layout)

A village in a deep valley on the smooth terrain, laid out by hand — the
same whatever the world's seed. Everything is in world block cells (x
east, z south) in `valley/valley-plan.ts`; the rest is worked out from it:

- **The plan** (`valley-plan.ts`): `VALLEY_SPINE` (the valley's line, west
  to east, with the floor's half width at each point); the arrival meadow's
  plaza and `VALLEY_ENTRY_CELLS`; the pond (`VALLEY_POND`, water at
  `VALLEY_WATER_LEVEL`, below the floor so the floor never reads as shore);
  the village square; the dirt road (`VALLEY_ROADS`); the village's prefabs
  (`VALLEY_BUILDINGS`, in `valley-buildings.ts` re-exported by the plan —
  the map editor's registry, see `map-editor`: the
  village fountain in the middle of the square with three market stalls
  facing it, two cottages, an apiary, a log cabin, a barn, a wheat field, a
  pen, the meadow's gazebo by the pond and its well, a picket-fenced cottage
  garden beside the log cabin, the windmill below the terrace with its back
  to it, the watchtower, and the chapel by the rift, its door towards it;
  no two footprints touch); the lamp posts beside the road
  (`VALLEY_LAMP_POSTS`: an oak fence post with a lantern on it, lighting the
  way at night). **Nothing a player can hop onto stands within a sprinting
  jump of the terrace's wall** on the village's side: a sprint jump off a
  one-block perch carries about five blocks and clears the two-block wall,
  which would skip the terrace's steps (`tutorial-course-physics.test.ts`
  leaps at it from every such foothold within six cells); the smithy's terrace (`VALLEY_TERRACE`: two blocks up,
  walled round, `VALLEY_TERRACE_STEPS` before its west end), the armoury
  (`VALLEY_ARMOURY`, the stone house on it), the training yard's fence and
  `VALLEY_DUMMY_POSTS`; the rift's plaza and `VALLEY_RIFT_ANCHOR`; the
  campfires and crafting stations; and `VALLEY_AREAS` (`village_square`,
  `terrace`, `armoury` — the ids are in `tutorial-areas.ts`).
- **The ground** (`valley-spine.ts`, `valley-ground.ts`):
  `valleyEdgeDistance` (how far beyond the floor's edge a point lies) and
  `valleyGroundHeight` — a gently rolling floor (0.05–0.45, so things set
  down on it rest in cell 0), walls rising from grassy foothills
  (`VALLEY_FOOTHILL_HEIGHT` over `VALLEY_FOOTHILL_RUN`) into cliffs that
  reach `VALLEY_RIM_HEIGHT` (24) by `VALLEY_WALL_RUN` (16) in
  `VALLEY_CLIFF_TERRACES` steps (`terracedRise`: rock risers between grassy
  ledges — steep columns render as bare `STONE`, level ones as grass), rough
  with crags part way up, a rim level to `VALLEY_RIM_FLAT_TO`, and peaks
  beyond; levelled
  pads under every building (`valleyBuildingPads`, their bounds a block
  round), the plazas and round the terrace, blended back over
  `VALLEY_PAD_BLEND`; the terrace's top exact at its height
  (`isTerraceTopVertex` — its rim slopes down out of sight under the wall's
  blocks); and the pond's bowl. `valley-cells.ts`: a column's ground,
  resting cell and a stable cell hash. `valley-surface.ts`: the road
  (`DIRT`), the square's and rift plaza's `GRAVEL` and `SNOW` on the peaks.
- **The blocks** (`valley-blocks.ts`, worked out once, bucketed per chunk,
  each claiming only cells nothing before it took): `valley-village.ts` (the
  prefabs on their pads with foundations, the terrace's `STONE_BRICKS`
  retaining wall and `COBBLESTONE` step, the armoury, stations, the yard's
  `OAK_FENCE` with its gate, campfires, the lamp posts), `valley-crags.ts` (the ridge of
  `STONE` / `MOSSY_STONE` crags on the rim, `VALLEY_CRAG_BAND`, 4–7 high
  rolling along it — set back from the rim's edge so its lip hides them
  from the valley floor, where a ring right at the edge read as a wall),
  `valley-greenery.ts` (oaks and birches about the floor's edges, pines on
  the foothills and the cliffs' grassy ledges up to `VALLEY_TREE_LINE`,
  never on bare rock — the biomes' tree builder, see
  `terrain` —, flowers and tall grass on the level floor, all kept clear of
  the road, plazas, pond, pads, lamp posts and terrace, and far from the crags).
- **Keeping everyone in.** Smooth ground can be walked up however steep
  (the movement physics only stops a single step's rise), so the valley's
  walls hold nobody; the **crags** do — a band two columns thick all round
  the rim, on its level ground, too tall to jump. Nothing tall (a tree, a
  building) stands near enough to them to step over.
- **The jump.** The terrace's wall is two blocks tall all round; its only
  way up is the one-block step before its west end — a jump, then
  another. (Terrain can't make a jump: a smooth rise is walked up.)
- `tutorial-terrain-generator.ts`: one heightfield tile a chunk sampled from
  `valleyGroundHeight` (tiles meet without a seam), with the surface patches
  and, on the pond's chunks, its water; and `valleyChunkBlocks`. Registered
  lazily, unlisted, in `Terrain/ChunkTerrainGenerator/registry.ts`.
- `tutorial-layout.ts`: `getTutorialLayout()` — what the simulation reads:
  `entry` cells, the `rift` (an `IDungeonGatePlan` spanning z, so the road
  walks straight through it), the `dummies` (`ITutorialDummyPost`: spawn id,
  mob, cell) and the `areas`; `tutorialAreaAt` finds a column's area,
  `tutorialCellFloorCentre` where a body stands in a cell.

## Steps (`Tutorial/steps/`)

A registry like every other: `TutorialStep.ts` (`tutorialStepIds`,
`ITutorialStepDefinition`: `title`, `instructions` — each line worded for
`keyboard` and `touch`, and a line that names controls for a `gamepad` too,
its buttons as `{token}`s (`TUTORIAL_GAMEPAD_TOKENS`: `{use}`, `{jump}`,
`{hotbar}`…) that the client fills with the bound button's name on the
player's pad (see `gamepad-controls`) —, `goal`, optional `grants` and
`completion_message`), one file per step, `registry.ts` (`TUTORIAL_STEPS` in
order, `getTutorialStepDefinition`, `tutorialStepIndex`,
`nextTutorialStepId`). Goals: `talk` to an NPC (finished by a reply of
theirs with `finish_tutorial_step` — the HUD marks them with a gold "!"),
`reach` an area, `defeat` a count of a mob type, `rift` (the last step;
finished by the server). Today: wake (talk to Wren), elder (talk to Elder
Maren; its completion line starts the quest), jump (`terrace`), arm (talk
to Captain Brannoc; grants `TUTORIAL_KIT` — sword, hunting bow, 16 arrows,
fire staff, berries), fight (`TUTORIAL_DUMMIES_TO_DEFEAT` training
dummies), seer (talk to Ilsa), rift. The `village_square` and `armoury`
areas stay on the map, unused by any step. Adding a step is a file, an id
and its place in the order (for `reach`, an area; for `talk`, a reply in
that NPC's dialog that finishes it). `RETIRED_TUTORIAL_STEP_IDS` maps a
step that is gone to the one a save on it resumes at (`walk` → `elder`;
`TutorialProgress`'s schema reads it through). Check the client's key
bindings before wording a hint.

## Simulation (`GameState/simulation/tutorial/`)

`state.tutorial` (`Tutorial/TutorialState.ts`) is set only in a world whose
generator is the tutorial's: the world worker passes
`tutorial: { exit_world_id: config.default_world_id }` to
`createDefaultGameState`. It holds each player's `TutorialProgress`
(`{ step_id, defeated }`), the posted dummies and their respawn ticks, and
the rift reminder ticks. `simulate.ts` runs `advanceTutorial` after the
dungeon steps:

- `tutorial-dummies.ts` — a `training_dummy` on every post once a player is
  in and its chunk is streamed (tagged `tutorial_spawn_id`, facing the
  yard's gate),
  stood back up `TUTORIAL_DUMMY_RESPAWN_SECONDS` after it is knocked down,
  whatever the world's mob spawning setting.
- `tutorial-rift.ts` — the dungeons' rift arch (`placeDungeonGate`,
  ephemeral) at the layout's `rift`, leading to `exit_world_id`.
- `tutorial-finish-through.ts` — `finishTutorialStepThrough`: an NPC's reply
  finishing a talk step, and any talk or reach steps before it — never
  across a defeat step.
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
  and forgets it. Joins and respawns land on the meadow's arrival cells
  (`generateSpawnLocationForWorld`).

The training dummy (`Combat/training-dummy-mob-type.ts`) is passive,
`stationary` (no wander, flee or knockback — `knockMobBack` checks it),
harmless, lootless and never a random spawn.

## Wire and client

`tutorialStatus` (`SocketEvents/AnnounceTutorialStatusEvent.ts`: world,
`step_id`, `defeated`) goes to the player's own room only: on arrival with
the greeting (`game-loop/post-tick-broadcast/broadcast-tutorial.ts`, `TUTORIAL_GREETING` — the
story's opening) and
whenever their place changes; tutorial chat lines are `serverMessage`s.
The tick drains `drainTutorialLog()` after both the inputs and the
simulation. Client: `useHandleTutorialStatusEvent` →
`stores/useTutorialStatusStore.ts` (cleared with the world-scoped stores, so
the rift out takes the panel down) → `game/hud/tutorial/TutorialPanel.tsx`,
top centre (below the touch menu row on touch screens), worded by the pure
`tutorial-status.ts` (`describeTutorialStatus` with a `TutorialWording`:
keyboard, touch, or a gamepad's family while one is in use). `GameModeBadge` sits lower
while it shows. The dummy's model is `game/world/mobs/TrainingDummyModel.tsx`;
the wiki's mobs page files it under "Training".

## Tests

Common `Tutorial/Tutorial.test.ts` (the plan: the people on the ground off
the road, clear of blocks; arrival, terrace, village on
its pads with no two footprints touching, the fountain in the square with
its stalls facing it, the lamp posts beside the road, the rift's clear plaza, areas, the crags' height, a flood fill
from the meadow that never gets past the crags; steps; generator),
`Tutorial/tutorial-course-physics.test.ts` (with the shared movement
physics: the terrace jumped up by its steps, never walked up or jumped onto
over its wall, nor from any fence, lamp post or door step near it; the valley's walls scrambled up in every direction, never
past the crags) and `GameState/Tutorial.test.ts` (the story's steps talked through —
`tests/npc-dialog-helpers.ts` —, no skipping past a talk or the yard, kit,
dummies, credit, rift, persistence; builder in `tests/tutorial-test-world.ts`); server
`world/WorldManager.test.ts` ("WorldManager and the tutorial"),
`world/WorldSwapController.test.ts`, `game-loop/GameTickTutorial.test.ts`,
`utils/config.test.ts`, the creation / deletion controller tests; client
`game/hud/tutorial/tutorial-status.test.ts`.
