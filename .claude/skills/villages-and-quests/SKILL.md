---
name: villages-and-quests
description: Lorahworld's villages and quests — the villages the biome generators lay out in the overworld (rolled `village`s out in the wilds, and the large `town` every biome world's spawn stands in), their procedural layout from a seed (a gravel square with a well or fountain and market stalls, main roads, lanes and trails, the map editor's prefabs on lots along them and on back lots behind, core / inner / outer zones, landmarks, farm plots on the outskirts, one building style and palette per village, the villagers' posts), the decor passes laid over it (footpaths, lamp posts, paving, square furniture, gates, yards with fences and gardens, clutter, hedgerows, trees and open ground), the ground that follows the land (a level pad under each building, slopes between), where one may be sited, the spawn plaza the town stands on and sprawls out from, the villagers posted as NPCs while players are near (only where the village was really built), no rifts inside a village (random or `/rift`), and the quest registry the villagers give from (slay / gather / clear-dungeon objectives, rewards, repeatable and chained quests, quest dialogs built from the quests), each character's quest log (persisted, counted, `questLog`), and the client's quest tracker, the "!" / "?" markers and the wiki's Quests page. Use when the user mentions villages, the town, the spawn town or where players spawn, villagers, the village elder, hunter, farmer, innkeeper or watch captain, quests, quest givers, quest logs or trackers, bounties, "!" or "?" over NPCs, rifts opening in villages, village streets, lanes, lots, outskirts, styles, decor, paving, lamp posts, benches, village gates, yards, gardens, fences or clutter, villages on hills, or adding a quest, a villager, a village building, farm plot, style or decor pass, or a kind of village.
---

# Villages and quests

Every biome world (`biome_v2`, the default, and the terraced `biome_v1`)
is built round a **town** at its spawn, and rolls **villages** out in the
wilds. Their people are NPCs (see `npcs-and-dialog`) who give **quests**.
Shared code: `@lorahworld/common/Villages` (`src/Villages/`),
`@lorahworld/common/Quests` (`src/Quests/`), the structure entries in
`Structures/structures/village.ts` and `town.ts`, and the server steps in
`GameState/simulation/villages/` and `simulation/quests/`.

## Villages as structures

`village` and `town` are structure types (see `world-structures`) of a third
layout kind, `"village"` (`IVillageStructureDefinition`: a `village:
IVillageSpec`). A plan carries a `village: IVillageSite` — the layout's
`seed`, its centre (the middle of its square), `floor_y` (the cell its
square rests in), the `max_extent` its ground holds it to (the town on
`biome_v1`), the `biome` its centre lies in (see "Flora") and `ground`, the sketch of the land its own ground is shaped
from. Everything is a pure function of the definition and that site.
`structureBlocks` / `structureBlocksInChunk` / `structureFootprint` /
`isCellInStructureClearing` handle it like a castle's.

**Footprint and clearing are two things.** The footprint
(`villageSiteFootprint`) is the whole square the village *could* sprawl
over, `villageSiteReach` cells either way of its centre — known without
laying the village out, so siting stays cheap. The clearing
(`villageClearing`: the layout's `bounds` + `VILLAGE_CLEARING_MARGIN`) is
what it did build on: wild trees, their canopies and boulders keep out of it,
and the woods come back between the two. `isCellKeptBareByVillage` keeps
grass and flowers off every cell with a use of its own (or a surface), so
wildflowers grow between the houses.

## The layout

`planVillageLayout(spec, seed, max_extent?, biome?)` (`village-layout.ts`, pure) /
`rollVillageLayout` (cached), all in cells from the centre. An
`IVillagePlan` is everything but the decor; an `IVillageLayout` is the plan
plus what the decor passes laid (`decor`, `surfaces`, `lamp_posts`,
`cells`) — `VillageLayout.ts`. In order:

1. **Style** — one of the spec's `styles` (`village-styles.ts`:
   `thatch_and_plaster`, `stone_and_brick`, `timber_and_log`), through all
   of the village: `weights` multiply the spec's own building weights,
   `palette` is what decor is made of (`lamp_post`, `yard_boundary`,
   `hedge`, `flowers`; `yards`: the share of fences that are hedges, the
   trees and crops of its yards; `streets`: its worn ground, footpaths,
   benches, gate posts, boundaries and trees) — already planted with the
   village's flora on `plan.style` (see "Flora").
2. **Streets** — the square, the main `roads` out of it (`road_reach`, a
   share of the extent), each carried on as a dirt **trail** that breaks up
   into patches, and **lanes** branched off any street at a right angle, in
   the emptiest quarter first, `spacing` cells from the square and the
   streets beside them, joined to a street close ahead of their end.
3. **Landmarks** — once each, in the spec's order (put the largest first):
   a lot in one of their zones near the square, else in any zone, else a
   back lot. One can still miss where there is no room.
4. **Frontages** — lots along the square's edges and both sides of every
   street, filled nearest the centre first until `building_count` is met.
   The **zone** a lot is in (`core`, `inner`, `outer`: `villageZoneAt`,
   `reach` a share of the extent) gives its `lot_gap` and `setback`, and
   which `buildings` may stand there (`zones`, `most`, `weight`).
5. **Outskirts** — the farm plots, two cells clear of everything, in their
   zones or else anywhere, each with a footpath to a street or a trail; the
   last few houses are given up when fewer than the least would fit.
6. **Infill** — houses on **back lots** behind the frontages while
   `building_count` is short, each joined to a street by a footpath of at
   most `max_back_path`.
7. **Stalls** round the square, the **residents'** posts, `bounds`, decor.

`building_count` is a target, room allowing: landmarks and infill count,
the centrepiece, stalls and plots do not. `buildings` holds the frontage
and back lots, `plots` the farm plots; each `IVillageLot` has its `kind`
(`frontage` / `back` / `plot`), `zone`, `setback` and `path`.

| File (`Villages/`) | Role |
| --- | --- |
| `VillageSpec.ts` | `IVillageSpec`, field by field: square, centrepiece and its offset, `market_stalls`, `roads` / `road_half_width` / `road_reach` / `trail_length`, `lanes`, `max_extent`, `zones`, `landmarks`, `buildings`, `building_count`, `max_back_path`, `outskirts`, `styles`, `residents` (`npc_type_id`, `chance`, `homes` — the prefabs they stand before), `lamp_spacing`, `streetscape` (how grand its streets are — see "Decor"), `keep_clear` (the town's spawn ground). |
| `village-streets.ts`, `village-trails.ts`, `village-lanes.ts` | `rollVillageRoads` (and `villageStreetRun`, a street as a run along its axis), `rollVillageTrails`, `rollVillageLanes`. |
| `village-frontages.ts`, `village-lots.ts` | `squareFrontages` / `streetFrontages`; `placeVillageLandmark` and `fillVillageFrontages`, which keep a rolled building until it fits. |
| `village-back-lots.ts`, `village-infill.ts`, `village-paths.ts`, `village-taken-cells.ts` | Ground off the streets: `backLotFinder` with `VILLAGE_BACK_LOT_CLEARANCE`, `fillVillageBackLots` (houses and plots alike), `villageWays` (the footpaths), `takenCellCounter` (which rects are free, at once). |
| `village-zones.ts` | `villageZoneAt`, `rollVillageBuilding` (the weighted roll: zone, `most`, style). |
| `village-square.ts`, `village-people.ts` | The centrepiece, the stalls (on the square's edges facing in, never across a road's mouth or `keep_clear`), the spots round the centrepiece for villagers without a home; `postVillageResidents`. |
| `village-building.ts`, `village-rect.ts` | `villageBuildingRect` (prefab bounds cached per turn), `villageFrontDirection`, `villageDoorstep` (the cell before the door, on the anchor's column, and the way out), `villageBuildingFrontPost` (the villager's spot, two along from the door). |
| `village-cells.ts`, `village-queries.ts` | What each cell is used for (`TVillageCellUse`: `unbuilt`, `pad`, `square_edge`, `square`, `road`, `lane`, `trail`, `path`, `building`, `reserved`, `decor`; `villageCellUses`, `villageCellKey`), and the questions asked of a plan (`villageLotRect`, `nearestVillageRoad`, `isAtVillageRoadEdge`, `isBeforeVillageDoor`, `isNearVillager`). |
| `village-pads.ts`, `village-elevation*.ts`, `village-ground-sketch.ts` | Its ground — see "Elevation". |
| `village-site.ts`, `village-land.ts` | Where it may stand — see "Siting". |
| `village-ground.ts` | `isCellInVillageClearing`, `villageSurfaceAt` (the layout's `surfaces`, as the paving pass left them — laid on `biome_v2` alone: on `biome_v1` the ground stays the terrace's own), `isCellKeptBareByVillage`. |
| `village-blocks.ts` | Every block, each cell once, cached grouped per chunk: the prefabs without foundations at their own level (`buildingY`), the decor at its cell's (`cellY`). |
| `village-residents.ts` | `villageResidentNpcs` (an NPC per post, id `<structure>_<cx>_<cz>_<i>`, feet on the ground there), `villageCentrepieceCells`. |

## Decor

Everything that joins the buildings up is laid by **passes**
(`Villages/decor/`), one kind of decor each, in the order of
`VILLAGE_DECOR_PASSES` (`registry.ts`: an earlier one has first claim on a
cell). `decorateVillage` surfaces the square (gravel), streets and trails
(dirt), then runs them:

| `pass_id` | Lays |
| --- | --- |
| `door_paths` | The footpaths of the lots, dirt until they are paved. |
| `lamp_posts` | The style's post and a `LANTERN` at the square's corners, the roads' mouths and along every street, sides alternating. |
| `paving` (`streets/paving.ts`, `paving-mix.ts`) | Surfaces only: the square, streets and footpaths in their streetscape's paving, patched by a smooth noise, one paving strewn into the next, with ragged verges, worn corners where streets meet and trodden footpath mouths. The town's square and inner roads are `COBBLESTONE`, then gravel, then dirt; a village's square gravel, its streets dirt and gravel. Of a lot's ground it touches only the cell at the street's edge. |
| `square_furniture` (`streets/`) | Benches looking on to the centrepiece, goods beside and behind the stalls, hedged flower beds and benches along the square's edge — never on the ways across it. |
| `village_gates` (`streets/village-gates.ts`, `lane-arches.ts`) | A lit post either side of each main road's end with a broken line of the style's `boundary` running out from it (a town's are stone pillars with banners); lantern arches over the mouths of a lane or two in a town. |
| `yard_boundaries` (`yards/boundaries.ts`) | Homes outside the core: front fences rolled a whole side of a street at a time (`street-frontages.ts`), so neighbours' lines run on; back yards with a gate left in them (`back-yards.ts`); or sides alone. `yard_boundary` or `HEDGE`. |
| `yard_gardens` (`yards/gardens.ts`) | Homes: pots by the door, flower beds along the front, rose trellises on plain walls, crop patches and small trees behind (in the core, pots and the odd trellis only). |
| `yard_clutter` (`yards/clutter.ts`) | What stands against each kind of building's walls and by the farm plots' gates, from `CLUTTER_KITS`. |
| `street_greenery` (`greenery/`) | Trees with a seat round the trunk on the square, trees along a town's main roads, and hedgerows (`hedgerows.ts`) where no lot fronts a street. |
| `open_ground` (`greenery/open-ground.ts`) | The rest: one roll of `VILLAGE_GROUND_FEATURES` to each square of a loose grid, most of it left grass, thicker towards the edge; and what farms keep outside their fences (`farm-stores.ts`). |

**Streetscape.** How grand a kind of village's streets are is its spec's
`streetscape` (`IVillageStreetscape`, `streets/VillageStreetscape.ts`), what
they are made of its style's `palette.streets`. Paving is a `base` with a
`patch` (the style's `worn_ground` when omitted) showing through where the
noise falls `patch_below`, listed out to a `reach` (a share of the extent)
for `roads`, `lanes` and `paths`. Without a streetscape the paving, square,
gate and greenery passes lay nothing.

| `streetscape` | `village` | `town` |
| --- | --- | --- |
| `square` | gravel, worn to the style's ground | cobblestone, patched with gravel |
| `roads` | dirt patched with gravel, less further out | cobblestone to 0.52, gravel to 0.74, dirt |
| `lanes` / `paths` | dirt and gravel / the style's `footpath` | gravel to 0.6, dirt / gravel to 0.5, dirt |
| `benches`, `square_pieces`, `square_trees` | 3, 3, 1 | 4, 6, 2–3 |
| `gate` | posts 2 high, the style's `gate_post` | stone brick pillars 4 high, a chiseled cap, a banner |
| `lane_arches`, `street_tree_spacing` | 0, none | 2, 7 |

**Helpers** a pass should reach for before writing its own:

- `villageLotGround(plan)` (`village-lot-ground.ts`): `isLot`, `isClear(x, z,
  reach)` — how the street and greenery passes stay off everybody's lots.
- `villageLotFrame(lot)` (`yards/lot-frame.ts`): a lot seen from its door,
  however it is turned — `along` 0 the door's column, `out` 1 the doorstep's
  row, 0 the building's front row, `-depth` the row just behind it; `cell`,
  `facingAlong`, `facingOut`. `isPlainWall(frame, along, out)`: a wall with no
  window or overhang to stand things against.
- `BoundaryLines` (`yards/boundary-lines.ts`): draws a fence, breaking it at
  ways and villagers, sharing a line already within
  `BOUNDARY_LINE_SPACING` (2) cells instead of doubling it, dropping runs too
  short to be one, joining other lines and lamp posts.
- `plantVillageTree(context, trees, x, z)` (`greenery/village-trees.ts`): one
  of the wild trees' own variants at a trunk height the village picks, whole
  or not at all, resting on its trunk's cell and clear of every lot.
- `villageStreetRun`, and `shuffled` (`shuffled.ts`).

A pass is an `IVillageDecorPass` (`VillageDecor.ts`): a `pass_id` and
`run(context)`. It asks and lays through the context (`decor-context.ts`),
whose functions may be destructured and which refuses — returns `false`,
nothing laid — whatever breaks a rule, so a pass may try any cell and go on:

- **Ask**: `plan`, `spec`, `usageAt`, `isFree`, `buildingAt`, `doorstep`,
  `lotRect` (a lot with its front yard), `nearestRoad`, `isAtRoadEdge`,
  `isBeforeDoor(x, z, reach = 2)`, `isNearVillager(x, z, reach = 1)`.
- **Lay**: `put(block)`, `putAll(blocks)` (all or none — anything of
  several blocks), `surface(x, z, terrain_type)`, `reserve(x, z)` (kept
  clear of later passes).
- **A block** is `{ block_type, x, z, dy }` (+ `facing`, `growth_stage`):
  `dy` 0 stands on the ground *of its own cell*. The ground slopes, so a
  thing spanning several columns that must sit level gives them all the
  same `rest_x` / `rest_z`.
- **Where**: whole cells inside `plan.bounds`, each cell once, never in or
  over a building or reserved ground (villagers' spots, `keep_clear`).
  Below `VILLAGE_OVERHEAD_CLEARANCE` (3) only on free ground
  (`villageFreeGround`: `unbuilt`, `pad`, `square_edge`), on the pass's own
  decor, or on the open ground it names in `stands_on` (`square`, `road`,
  `lane`, `trail`, `path`). From there up it may hang over other decor too,
  and over open ground with `hangs_over: true`. `surface` leaves the
  square, streets and trails alone unless they are in `stands_on` — and even
  then their `square_edge`, `reserved` and `decor` cells: the town's cobbles
  leave a gravel rim, and gravel where players appear.
- **Ways stay open**: `reachability.test.ts` walks every test village from
  its square to every door, footpath, street, trail and villager. Every pass
  must keep it green.
- **Doors are the pass's own business**: `put` does not refuse the free
  cells before one — ask `isBeforeDoor`.
- **`random`** is the pass's own stream, seeded from the village's seed and
  its `pass_id`: no other pass shifts its rolls, and renaming it re-rolls it.

## Flora

The style says what a village is *built* of, its **flora**
(`Villages/flora/`) what *grows* in it: a cherry-lined thatched village in a
grove is cacti behind picket fences in the desert.

- **The biome** is the site's (`IVillageSite.biome`): `planBiomeVillageSite`
  (`biomes/village-sites.ts`) sets it, for both generators, to that of the
  chunk holding the village's *centre* — often not the chunk that rolled it.
  A village straddling two biomes is planted for its centre's throughout.
  The spawn town has none: it stands on its plaza of grass. Sites are
  planned anew from the seed, never stored or sent.
- **The registry** (`flora/registry.ts`): `VILLAGE_FLORAS`, a file each in
  `flora/floras/`, and `BIOME_VILLAGE_FLORAS`, biome → flora.
  `villageFloraFor(biome?)`; no biome is `temperate`, which has no
  `planting` of its own — the styles' palettes are what is planted there.
- **An `IVillageFlora`** (`VillageFlora.ts`): `planting` takes the place of
  the style's `flowers`, `crops`, trees (`street_trees`, `square_trees`,
  `trees`, `yard_trees`) and scales its `hedges` (0: the style's
  `yard_boundary` wherever a hedge would be); `grounds` is what comes up on
  open ground, the raised beds' soil, what climbs the walls, and how thick
  it all is (`growth`, per ground feature; `gardens`); `builds` is the
  land's say in what is built — a factor per prefab over the style's
  `weights` (0: never), for the plots that are planted in themselves (no
  orchard, lily pond or village green in the dunes or on the ice; more
  graveyards in a dead forest, lumber yards in the taiga).
- **Passes** read `plan.style.palette` (planted by `plantVillageStyle`) and
  `plan.flora.grounds`. Never name a living block in a pass: a new one is a
  field of either. Only a flora with `builds` changes the layout (which
  prefabs are rolled, so everything after them); with none, a village is
  laid out as it would be on green land and only its planting differs.
- **Adding a biome** is a line in `BIOME_VILLAGE_FLORAS`; **a flora** an id,
  a file and a line in `VILLAGE_FLORAS`, and a biome of it in
  `VILLAGE_TEST_BIOMES` (`tests/village-test-layouts.ts`), which has the
  decor rules and reachability walked there. Match what the biome grows wild
  (`biome-registry.ts`, `flower-patches.ts`, `boulder-kinds.ts`). Trees on
  the square and streets need trunks tall enough for their crowns to clear
  `VILLAGE_OVERHEAD_CLEARANCE` (the flora test checks); forked variants are
  not for villages — their stems lose their feet.
- What prefabs plant (the orchard, the cottage garden, the graveyard's
  tree) is the prefab's own, whatever the biome: a flora keeps one out
  with `builds`, it cannot replant it.

## Elevation

A village follows its land: level under each building, sloping between.

- **Sketch** (`village-ground-sketch.ts`): the land's height every
  `VILLAGE_SKETCH_STEP` (4) cells over the footprint, taken when the site is
  planned and carried on it (`IVillageSite.ground`). A site without one —
  terraces, the wiki's samples — is level at `floor_y` throughout.
- **Pads** (`village-pads.ts`, `villageLayoutPads`): the square, then every
  building and plot, each with `VILLAGE_PAD_MARGIN` (1) cell round it.
- **Levels** (`village-elevation-levels.ts`, `levelVillagePads`): the square
  lies at `floor_y`; every other pad at a whole block, the land's at its
  building's front, pulled in so neighbours differ by no more than
  `villagePadStep` — nothing where their cores touch, else a block, and
  half a block a cell across wider gaps (`VILLAGE_GROUND_MAX_SLOPE`, 0.5: what
  a player walks up). A pad's **core** (`villagePadCore`: the building's
  cells and its doorstep) is always flat; only its margin gives way, to a
  neighbour at another level.
- **Field** (`village-elevation-field.ts`, `villageHeightGrid`): between the
  pads the land, drawn towards their levels within `VILLAGE_PAD_BLEND` (4)
  cells and limited to that slope (but between two houses one cell apart).
- **Read it** through `villageElevation(definition, site)`
  (`village-elevation.ts`, cached per site): `heightAt(x, z)` in world
  units, `cellY(x, z)` the cell something rests in, `buildingY(building)`.
  `cellY` is the cell holding its column's lowest ground, or the one above
  where that leaves the block at most `VILLAGE_RESTING_LIFT` (0.25) clear —
  or ground a hair under a level would bury a fence to its top. A pass
  cannot see the ground, so a fence line may still break at a step.

`biome_v2`'s side is in `biomes/smooth/` (constants in its `constants.ts`):
`village-hills.ts` lowers the hills under a village to `VILLAGE_HILL_SCALE`
(0.35) of themselves, growing back from `VILLAGE_HILL_INSET` inside its
footprint to `VILLAGE_HILL_FADE` beyond; `village-levelling.ts` gives every
vertex on the footprint the village's height and blends back to the land
over `VILLAGE_LEVEL_BLEND`, from a tile's 3 × 3 neighbourhood
(`villagesAround`); `village-surfaces.ts` lays its surfaces over the biome
blend's patches. Whatever reaches past a footprint must stay under a chunk
less the tile's apron vertex, or neighbouring tiles disagree at their border.

## Siting

Villages are rolled per biome in `BIOME_STRUCTURE_CHANCES` (kinder land;
never the dead forest or mountains; often, since few of those rolled find
ground) and spaced like every structure. `biomes/village-sites.ts`'
`planBiomeVillageSite` → `planVillageSite` (`village-site.ts`) **never lays
the village out**: it takes the footprint and surveys the land under it.

- **Room.** The footprint starts in the chunk that plans it and must end
  within `villageSiteSpan(chunk_size)`, `VILLAGE_NEIGHBOUR_GAP` short of
  the next structure `STRUCTURE_MIN_CHUNK_DISTANCE` chunks on (71 cells at
  chunk size 10). `villageSiteStartRange` is the slack that leaves: a
  village of `max_extent` 32 is 69 cells wide and starts in the first three
  cells of its chunk — a much wider kind would not fit at all.
- **Land** (`TVillageLand`, `village-land.ts`), from the ground's
  `villageLand()`: `rolling` on `biome_v2` (`smooth/village-land.ts`) — every
  chunk dry, off the plaza and `VILLAGE_SPAWN_EXCLUSION_CHUNKS` from spawn,
  the sketch rising at most `VILLAGE_MAX_RISE` (10) in all and
  `VILLAGE_MAX_STEP_RISE` (2.2) from one sample to the next; `terraced` on
  `biome_v1` — every chunk flat at one level, so its villages are next to
  never found.

**The town and the spawn.** Chunk (0, 0) plans the **town**
(`planBiomeSpawnTown` → `planSpawnTown`; `planChunkStructures` returns it
alone there), and `planStructuresOverlappingChunk` finds it for any chunk it
covers (it is left out of `structureSpanChunks`). It is never surveyed, only
given ground (`ISpawnTownGround`, the structure ground's `spawnTownGround()`):

- on **`biome_v2`** its square lies at the plaza's level and its spec's
  whole `max_extent` (54) reaches out past the plaza over the starting
  lands, following them like a village's ground (never below
  `SPAWN_PLAZA_MIN_HEIGHT`);
- on **`biome_v1`** it is held to the plaza (`SPAWN_PLAZA_CHUNK_RADIUS`, 4
  chunks: an extent of 38), level, with about a third of the buildings —
  and may go without one of its landmarks.

Its `landmarks` are the town hall, tavern, chapel, barn, smithy, windmill,
watchtower and log cabin; every kind of villager always lives there.
Players appear in `generateRandomSpawnLocation`'s area, x −4..4, z 0..8 — the
town's `keep_clear`, on the square south of the fountain
(`centrepiece_offset` [0, −7]): nothing is built there and it is dead level
(`biomes/villages.test.ts` holds it, both generators, several seeds).
Changing the plaza, a spec or a village prefab moves only ungenerated
chunks: an existing world keeps its old spawn until it is regenerated, and
a village half explored would be cut off at the edge of what was.

## Villagers (server)

`postVillageResidentsIfDue` (builder `maybePostVillageResidents`, run after
the garrisons in `simulate.ts`), every
`VILLAGE_RESIDENT_CHECK_INTERVAL_SECONDS`: the villages within
`VILLAGE_RESIDENT_RADIUS` of any player (`listVillagesNear` — the world's
generator's plans, nothing read back) have their people put into
`state.npcs`, **if the village was built there** (a block of its
centrepiece stands in `state.blocks`: a chunk not streamed, or a world
generated before villages, shows none). `state.village_residents` (in
memory) keeps each roused village's npc ids and footprint; once no player is
within `VILLAGE_RESIDENT_DISMISS_RADIUS` its people are removed (talks with
them ended, `forgetNpcConversationsWith`). Any change logs `npcsChanged`
(`TNpcLogEntry`); the broadcast then sends `npcsInWorld` to everyone in the
world (`broadcast-npcs.ts`).

## No rifts in villages

`village-rift-exclusion.ts`: `riftColumnsAllowedNear` (no column within
`VILLAGE_RIFT_MARGIN` of a village) is passed to
`findDungeonPortalSpot` / `findDungeonPortalSpotNear` (`TRiftGroundNear`) and
checked by `planDungeonPortalAt` for the arch, its approaches and its
arrival columns. An admin's `/rift` standing in a village is refused
`in_village` (`isInVillage`; phrased by `explain-admin-player-command-failure.ts`).
"In a village", here and for rousing its villagers, is `listVillagesNear`'s
(`world-villages.ts`): an `IWorldVillage`'s `footprint` is the village's
*clearing*, not the square it may sprawl over — that square is only checked
first, so no village out of reach is laid out.

## Quests (`Quests/`)

A registry: `QuestId.ts` (append only — ids are persisted),
`QuestDefinition.ts` (`giver` NPC type, `objective` — `slay` mob types ×
count, `gather` a crafting ingredient (an item or a material group, taken at
hand-in), `clear_dungeon` × count —, `rewards` (items, paid in full, the rest
dropped at the feet; experience into skill trees), `repeatable`, `requires`,
and the giver's words: `ask`, `offer`, `accepted`, `progress`, `turn_in`,
`complete`), one file per quest in `quests/`, `registry.ts`
(`listQuestsGivenBy`).

- `QuestLog.ts` — `{ active: { quest_id, progress }[], completed }`
  (`createQuestLogSchema` drops unknown ids), `normalizeQuestLog`.
- `quest-status.ts` — `getQuestStatus`: `locked` / `available` / `active` /
  `ready` (gathering: counted from what is carried) / `completed` (not
  repeatable); `questGiverMarker` ("ready" before "available").
- `quest-log-changes.ts` — pure `withQuestStarted` / `Abandoned` /
  `Completed`, `creditQuestKill`, `creditQuestDungeonClear`.
- `quest-dialog.ts` — `buildQuestGiverDialog({ greeting, quests, topics })`:
  the greeting holds three replies per quest (hand in when `ready`, ask after
  when `active`, ask about when `available` — `quest_status` conditions, one
  offered at a time) and the quest's nodes (`<id>_offer`, `_accepted`,
  `_progress`, `_abandoned`, `_done`) with the `start_quest`,
  `complete_quest` and `abandon_quest` actions.

Dialog side (`Npcs/dialog/`): `TDialogCondition` gained `quest_status`,
`TDialogAction` the three quest actions; `IDialogContext.questStatus`.
`MAX_DIALOG_CHOICES` (16) bounds a node's replies (the wire index);
`MAX_OFFERED_DIALOG_CHOICES` (6) the replies offered at once —
`Npcs.test.ts` checks every node in every circumstance its conditions see.

## Quests (server, `GameState/simulation/quests/`)

`state.player_quests` (uid → log) is set on join from
`PersistedCharacterState.quests` (`character_states.quests`, migration
`00030`), snapshotted on leave. Kills credit the killer and the members
of their party within `PARTY_SHARE_RADIUS` of them in the world
(`onMobKilled` → `creditPartyQuestKill`, see the `social` skill's
*Parties*); a dungeon's clear credits every
participant (`onDungeonCleared` on the dungeon opts → 
`creditPlayersQuestDungeonClear`). `quest-actions.ts` runs the dialog
actions (`npc-dialog-actions.ts`). Everything logs `TQuestLogEntry`s
(`questLogUpdated`, `questMessage`), drained after the inputs and the
simulation (`drainQuestLog`); `broadcast-quests.ts` sends `questLog` (the
whole log, `AnnounceQuestLogEvent`, once a tick per player — a join logs one)
and the lines as `serverMessage`s.

## Client

`stores/useQuestLogStore.ts` (world-scoped; the next join resends it) ←
`hooks/useHandleQuestEvents.ts` (chimes `quest_accepted` /
`quest_complete`, `audio/quest-sound-effects.ts`, via
`game/quests/quest-log-changes.ts`). `hud/quests/QuestTracker.tsx` under the
minimap (`game/quests/quest-tracker-view.ts`: progress, gathering counted
from the inventory, "Return to the …" once done). `game/npcs/npc-quest-marker.ts`'s
`npcMarker`: "!" (tutorial talk, or a quest on offer), "?" (one to hand in),
drawn by `NpcsRenderer` / `NpcCharacter` (`npcQuestMarkerTexture(symbol)`).
Debug handle: `getQuestLog()`. Wiki: `/docs/quests` (`quest-wiki-stats.ts`),
the People page's villagers section, the Structures page's village and town
entries (`structure-wiki-stats.ts`: villagers, a typical one, rifts).

## Adding things

- **A quest:** an id (appended), a file in `Quests/quests/`, the registry
  entry, and its id in its giver's dialog spec (`Npcs/dialogs/<giver>.ts`'s
  `quests`). Keep a giver to three quests (six offered replies at most).
- **A villager:** an NPC type (see `npcs-and-dialog`) whose dialog is
  `buildQuestGiverDialog`, and a `residents` entry in the village specs.
- **A building kind:** a prefab (see `map-editor`: the door or way in at the
  front, south, on the anchor's column — `villageDoorstep` and the footpath
  start there — and its front row the front of its bounds) and an entry in
  the specs' `buildings` (`weight`, `zones`, `most` for one there should be
  few of) or `landmarks`; weigh it in `VILLAGE_STYLES` where a style
  should build more or fewer. A small one without a `most` fills every gap.
  Villages stand it on its level pad without its foundation. A house gets a
  yard and a garden by being in `HOMES` (`decor/yards/yard-kinds.ts`), and
  clutter by an entry in `CLUTTER_KITS`.
- **A plot:** the same, in `outskirts.plots` — and in the farmer's `homes` if
  the farmer should be found beside it, and in `VILLAGE_FARM_STORES`
  (`decor/greenery/farm-stores.ts`: stacks side by side, each bottom block
  first) if it keeps hay, wood or a harvest outside its fence.
- **Clutter:** a piece in `CLUTTER_PIECES` (`decor/yards/clutter-kits.ts`:
  blocks `at` cells along a wall, `dy`, which way an orientable one `faces`) and its id in
  the kits of the prefabs that have it (`pieces`, `sides`, `chance`).
- **An open-ground feature:** an entry in `VILLAGE_GROUND_FEATURES`
  (`decor/greenery/ground-features.ts`): its `weight` in each zone, against
  `grass`, and a `lay` that tries and leaves out what does not fit.
- **A style:** an id in `villageStyleIds`, its entry in `VILLAGE_STYLES`
  (`weights` over the specs', `palette`) and the id in the `styles` of the
  kinds that may be built in it. `Villages.test.ts` checks that a style's
  village builds mostly its own houses.
- **A decor pass:** a file in `Villages/decor/` exporting an
  `IVillageDecorPass`, listed in `VILLAGE_DECOR_PASSES` where its claim
  belongs (ways first, then what lines them, the yards, and whatever fills
  the rest last); take materials from
  `plan.style.palette`. `decor.test.ts` holds the rules over everything laid
  in every test layout and `reachability.test.ts` the ways; add a test of
  what the pass is for.
- **A kind of village:** a structure id, a definition with a `village`
  spec, chances in `BIOME_STRUCTURE_CHANCES` (appended to
  `structureTypeIds`, whose order is `STRUCTURE_ORDER`), a `max_extent`
  that leaves it room (`villageSiteSpan`), and `VILLAGE_TEST_KINDS`.
- New content reaches clients: raise the minimum client version
  (`client-versions`).

## Tests

Common `Quests/Quests.test.ts`, `Npcs/Npcs.test.ts` (quest givers, offered
replies), `GameState/Quests.test.ts` (taking, counting, handing in, giving
up, persistence, join), `Villages/Villages.test.ts` (the layout: reach,
overlaps, footpaths from every door, plots, lanes, density by zone, styles,
residents and landmarks, blocks), `Villages/decor/decor.test.ts` (the
passes' rules), `decor/reachability.test.ts` (every way still open),
`decor/streets/streets.test.ts`, `decor/yards/yards.test.ts` and
`decor/greenery/greenery.test.ts` (what each lays),
`Villages/village-elevation.test.ts` (pads flat, slopes
walkable), `Villages/village-site.test.ts` (land taken and refused, room),
`Terrain/ChunkTerrainGenerator/biomes/villages.test.ts` (in the real
generators: the town round spawn, spawn ground level and empty, every block
and villager on the ground, tile borders agreeing, surfaced, no wild tree inside).
The layout and decor tests walk `src/tests/village-test-layouts.ts`:
`villageTestLayouts()` is every kind (`VILLAGE_TEST_KINDS`) over
`VILLAGE_TEST_SEEDS`, and the town again held to `TOWN_PLAZA_EXTENT` — laid
out once per test file, so check a new rule over all of them. Each carries its
`site` (level ground at the origin), and `villageTestBlocks(tested)` builds
its blocks once; a test file that walks them all calls
`setDefaultTimeout(VILLAGE_TEST_TIMEOUT_MS)`.
`GameState/Villages.test.ts`
(villagers out and home, never where unbuilt; rifts never in or beside a
village; `/rift` refused); server `character-state-row-mapping.test.ts`;
client `quest-tracker-view.test.ts`, `npc-quest-marker.test.ts`, the wiki
stats tests.
