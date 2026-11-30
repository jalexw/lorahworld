---
name: fishing
description: Lorahworld's fishing — the fishing rod (the `fish` use action, made by hand from sticks and fibre), casting at open water (`castFishingLine`, the client's water aim and `checkFishingCast`), the float landing and fish biting after a wait (sooner in the rain and with the fishing tree), reeling in (`reelFishingLine`) a bite to land the catch — too early empty, too late it gets away —, lines dropped with the rod or snapped by walking off, the catch registry (fish, junk and treasure by habitat: shallow or deep, mild or cold water, day or night) and luck, the fishing skill tree, `fishingLineUpdated` and the joiner's snapshot, the client's rod model and its tip anchor, the float and line renderer, the cast and reel clips, the crosshair hint, the sounds, the fish items and grilled fish, the pufferfish's water breathing brew, the lake test world and the wiki's /docs/fishing page. Use when the user mentions fishing, a fishing rod, casting, a float or bobber, a fishing line, bites, reeling in, fish (perch, trout, bass, salmon, pufferfish, moonfish, golden carp), grilled fish, catches, junk or treasure from the water, the fishing tree or its skills, or adding a fish or a catch. Swimming itself is the `movement-physics` skill's.
---

# Fishing

A rod casts a line at open water; a fish bites after a while; reeling it
in while it bites lands it. Everything a line can bring up is an entry of
the **catch registry**, weighted by the water the float lies in.

## Common (`packages/lorahworld-common/src/Fishing/`, `@lorahworld/common/Fishing`)

| File | Role |
| --- | --- |
| `fishing-constants.ts` | `FISHING_CAST_REACH` (14, horizontal from the feet), `FISHING_MIN_WATER_DEPTH` (0.4), `FISHING_LINE_MAX_LENGTH` (22 — past it the line snaps), `FISHING_ROD_TIP_HEIGHT_FRACTION` (where the line leaves the rod for the sight check), the cast's flight time (`FISHING_CAST_BASE_FLIGHT_SECONDS` + per block), the bite waits (`FISH_BITE_MIN/MAX_WAIT_SECONDS` 6–16 for the first, `FISH_REBITE_*` 4–12 after one gets away, never under `FISH_BITE_MIN_POSSIBLE_WAIT_SECONDS`), `FISH_BITE_RAIN_WAIT_MULTIPLIER` (0.75), `FISH_BITE_WINDOW_SECONDS` (1.1), `FISHING_DEEP_WATER_DEPTH` (2.5) and `FISHING_COLD_WATER_RADIUS` (8). |
| `fishing-water.ts` | `IFishingWater` — `depth`, `climate` (`mild` / `cold`: snow or ice within the radius, `classifyFishingClimate`), `time` (`fishingTimeOfDay` from the daylight phase: night from just after sunset to just before sunrise; no clock is day) and `raining`. `fishingClimateSamplePoints` (the float and two rings). |
| `FishingCatchId.ts`, `FishingCatchDefinition.ts`, `catches/`, `catch-registry.ts` | `FISHING_CATCHES`: per catch its `display_name`, `kind` (`fish` / `junk` / `treasure`), the `item_type_id` it is and its `quantity`, `habitats` (an ordered list of `{ depth?, climate?, time?, weight }` — the first that holds in a water is its weight there; none, it does not bite there), `lucky` (luck scales it up) and `experience`. `fish-catches.ts`: perch (mild shallows), trout (anywhere), bass (deep), salmon (cold), pufferfish (mild deep), moonfish (night), golden carp (rare, lucky). `oddment-catches.ts`: the sodden stick (a `tree_stick`) and water lily (`lily`, mild) — junk —, sunken arrows, a lost flask, a healing and a water breathing draught — treasure, lucky. `listFishingCatchesOf(item)`. |
| `fishing-modifiers.ts` | `resolveFishingModifiers(skills)` → `bite_wait_multiplier` (≥ `MIN_FISH_BITE_WAIT_MULTIPLIER`), `bite_window_multiplier`, `luck`, `double_catch_chance` (≤ `MAX_DOUBLE_CATCH_CHANCE`) — character modifiers `fishing_bite_wait`, `fishing_bite_window`, `fishing_luck`, `double_catch_chance`. |
| `roll-catch.ts` | `fishingCatchBaseWeight`, `fishingCatchWeight` (lucky × (1 + luck); junk × (1 − luck / 2)), `getFishingCatchShares(water, modifiers)` (the wiki's shares), `rollFishingCatch(water, modifiers, random)` (weighted pick, quantity rolled, a fish doubled by the second-fish chance). Pure. |
| `fishing-bite.ts` | `rollFishBiteWaitSeconds({ rebite, raining }, modifiers, random)`, `getFishBiteWindowSeconds(modifiers)`. |
| `fishing-cast.ts` | `checkFishingCast(collision, feet, rod_tip, x, z)` — open (unfrozen) water there, within reach, at least the minimum depth over the floor beneath the surface (a block standing in the water counts as the floor), nothing solid on the line from the rod's tip to just over the surface (`segmentSolidEntry`) — the server's rule and the client's aim alike; `TFishingCastRefusal` and `FISHING_CAST_REFUSAL_MESSAGES`; `fishingCastFlightSeconds`. |
| `water-surface-raycast.ts` | `raycastWaterSurface(collision, origin, direction, max_distance)`: where a sight line first meets open water's surface, before the ground or a block (quarter-block march, then halving). The client aims with it. |
| `FishingLineState.ts` | `createFishingLineStateSchema` (the line in the game state: rod slot, `cast_from`, `float_position`, `cast_tick`, `lands_tick`, `bite_tick`, `bite_ends_tick` while biting), `createFishingLineSnapshotSchema` / `snapshotFishingLine` (what clients see: no `bite_tick`, just `biting`) and `fishingLineUpdateReasons` (`cast`, `bite`, `escaped`, `caught`, `reeled`, `snapped`, `dropped`, `snapshot`). |

Tests: `Fishing/Fishing.test.ts` (the registry's invariants, shares, luck,
rolls, bites, casting and the raycast), `GameState/Fishing.test.ts` (the
whole cast → bite → reel loop, an early reel, an escape and a rebite,
refusals, a line dropped, snapped or leaving with its angler).

## The server (`GameState/simulation/fishing/`)

| File | Role |
| --- | --- |
| `apply-cast-fishing-line.ts` | `resolveCastFishingLine`: alive, not swimming (`movement.swimming`), a rod in the request's hotbar slot (`isHoldingFishingRod`), `checkFishingCast` from the feet and the rod tip over them → `state.fishing_lines[uid]` (replacing a line out), the first bite rolled from where the float lands; logs `cast`. |
| `apply-reel-fishing-line.ts` | `resolveReelFishingLine`: no line, nothing; biting (`bite_ends_tick` not yet passed) → `rollFishingCatch` from `fishingWaterAt` the float, into the inventory (`addItemToInventory`; what does not fit drops at the feet), `grantSkillExperience(..., "fishing", experience)`, logs `caught` with the catch; else logs `reeled`. The line is in either way. |
| `advance-fishing-lines.ts` | Once a tick (`sim.fishing`, after the farming and before the drops): a line is dropped (`dropped`) when its angler is gone, dead, swimming, not interacting (a spectator), holds another hotbar slot (`player_held_items`) or no longer a rod in its slot; snapped (`snapped`) past `FISHING_LINE_MAX_LENGTH`; a bite starts at `bite_tick` (`bite`, window from the skills) and ends unreeled at `bite_ends_tick` (`escaped`, the next bite rolled). |
| `fishing-water-at.ts` | `fishingWaterAt(state, chunk_size, world, float)`: depth to `floorHeightBelow`, cold from `surfaceTerrainTypeAt` round the float, the daylight phase, `isWorldRaining` (the weather's precipitation). |
| `fishing-lines.ts`, `fishing-log.ts`, `fishing-simulation-opts.ts` | The state's lines (absent when nobody fishes), the log entry (`uid`, `reason`, the line snapshot or null, the `catch`), the opts (the dropped-item opts plus `logCombat` for the tree's `skillsUpdated` and `logFishing`). |

The builder: `applyCastFishingLine`, `applyReelFishingLine`,
`advanceFishing`, `drainFishingLog`; `leaveGame` clears the line. The
game server: `castFishingLine` / `reelFishingLine` are world inputs (in
`GameModes/world-interaction-inputs.ts`, so a spectator's are dropped),
through `socket-handlers/world-inputs/`, `WorldManager`, the worker
messages, the action queue and `process-inputs.ts`; `game-tick.ts` drains
the input pass's fishing log and the simulation's, and
`broadcast-fishing.ts` sends each entry as `fishingLineUpdated` to the
world and every line out to a joiner (`snapshot`, to their room). Tests:
`game-loop/GameTickFishing.test.ts` (on the lake test world).

## Items, recipes and the tree

- `Inventory/fishing-item-types.ts`: `fishing_rod` (`use_action: { kind:
  "fish" }`, gear — `equipment.ts`), the fish (food — `consume` — except
  the `pufferfish`, an ingredient), `RAW_FISH_ITEM_TYPE_IDS` (the
  `raw_fish` material group). `grilled_fish` is a dish with the home
  cooking (`cooking-item-types.ts`).
- `Crafting/recipes/fishing-recipes.ts`: the rod (3 sticks + 2 of the
  `fibre` group — tall grass or wool — by hand), grilled fish (any
  `raw_fish` at a campfire) and `pufferfish_water_breathing_potion` (a
  flask and a pufferfish at an alchemy table, training alchemy).
- `SkillTrees/trees/fishing.ts` (category `gathering`, training `fishing`):
  Patient Angler / Quick Reflexes, Lucky Lure / Bountiful Catch / Steady
  Line, Old Salt.

## Client (`apps/lorahworld-client/src/game/`)

| File | Role |
| --- | --- |
| `fishing/fishing-aim.ts` | `aimFishingCast(uid)`: the crosshair's sight line (`computeAimSight`) to the water (`raycastWaterSurface` over `physics/active-world-collision.ts` — the prediction's live collision, set by `PhysicsEngineProvider`), checked by `checkFishingCast`. |
| `fishing/fishing-controls.ts` | `createFishingControls`, the right click's `fish` branch in `useCombatControls`: a line out (`getFishingLineView`) reels in (`fishing_reel` clip and sound), else a valid aim casts (`fishing_cast` clip and sound, `castFishingLine` with the float's point) — swimming or a refused aim toasts why (throttled). `FISHING_CAST_ANIMATION_SECONDS` / `FISHING_REEL_ANIMATION_SECONDS` match the clips. |
| `fishing/fishing-hint.ts`, `hud/fishing/FishingHint.tsx` | Under the crosshair with a rod in hand: cast / why not, reel in, and "A bite!" big while a fish bites (the aim polled every 100 ms, the line followed at once through a store subscription — the bite window is short). |
| `stores/useFishingLinesStore.ts`, `stores/fishing-line-views.ts` | Every line in the world by angler: the snapshot and when (this client's clock) it was cast and began to bite. Cleared with the world, pruned on `playerLeft`. |
| `hooks/useHandleFishingEvents.ts` | `fishingLineUpdated` → the store; a bite splashes the water (`world/water/water-splash-requests.ts`, drained by `WaterEffects`); the local player's bite, catch (toast with the catch's name), escape and snap sound and say so. |
| `world/fishing/FishingLines.tsx`, `float-motion.ts` | Each line's float (`items/fishing/FishingFloat.tsx`) flying out in an arc, bobbing, jerked under while biting (`fishingFloatPose`, pure), and the line from the rod tip, sagging slack or taut (`writeFishingLinePoints`, never lower than the float: slack lies along the water); the line's buffers are disposed when it goes; the landing splashes (and plops, the local player's own). |
| `items/fishing/FishingRodModel.tsx`, `fishing-rod-dimensions.ts`, `fishing/rod-tip-anchors.ts`, `items/held-item-holder.ts` | The rod (cork grip, reel, guides, tip ring, the float hooked on while no line is out); its tip registers by holder — `HeldItemHolderContext` (`uid`, `world` or `first_person`), provided by `PlayerRenderer`, `MultiPlayerRenderer` and `FirstPersonHeldItem` — and the line reads it (`readRodTipWorldPosition`). Grip `FISHING_ROD_FORWARD_TILT_RADIANS` with the staff's carry. |
| `items/fishing/FishModel.tsx`, `fish-palettes.ts` | Every fish (and grilled fish) held by the tail: one parametric body in its icon's colours, with the species' markings; the pufferfish's spikes, the moonfish's glow. |
| `character/CharacterAnimations/clips/fishing/` | `fishing_cast` and `fishing_reel`, upper-body one-shots (the first-person view maps them to its `cast` and `loose` arcs). |
| `audio/fishing-sound-effects.ts` | `fishing_cast`, `float_plop`, `fish_bite`, `fishing_reel`, `fish_caught`, `fish_escaped`. |
| `world/textures/fishing-sprites.ts` | The icons (grilled fish's listed with the dishes' in `cooking-sprites.ts`); render with `scripts/render-item-icons.ts`. |

The wiki: `/docs/fishing` (`app/docs/fishing/page.tsx`,
`components/docs/fishing-wiki-stats.ts`): how to fish, swimming, a table of
each catch's share per kind of water (`FISHING_WIKI_WATERS`), and an entry
per catch; item pages get the rod's rows and a "Fished up" row.

Try it: the lake test world (`TestWorlds/lake-test-world.ts`,
`DEFAULT_WORLD_ID=test-lake`) has a beach, deep water and a stone pier out
over it.

## Recipes

**Add a fish (or any catch):** an id in `FishingCatchId.ts` and an entry in
`catches/` (its item, habitats, experience; `lucky` for a rare one) — a new
item needs its item type (in `fishing-item-types.ts`, appended to
`ItemTypeId.ts`), a sprite in `fishing-sprites.ts`, a `FISH_MODEL_SPECS`
entry and a `HeldItemModel` line; add it to `RAW_FISH_ITEM_TYPE_IDS` to let
a campfire grill it. The roll, the wiki's table and its entry follow.
New content: raise the minimum client version (`client-versions`).

**Make a catch bite somewhere new:** add a habitat (habitats are checked
in order — put the narrower one first) or a new water condition in
`IFishingWater` (read in `fishingWaterAt`, quoted in `FISHING_WIKI_WATERS`).
