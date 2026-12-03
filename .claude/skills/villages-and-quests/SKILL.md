---
name: villages-and-quests
description: Lorahworld's villages and quests — the villages the biome generators lay out in the overworld (rolled `village`s out in the wilds, and the large `town` every biome world's spawn stands in), their procedural layout from a seed (a gravel square with a well or fountain and market stalls, dirt roads, the map editor's prefabs set along them facing the road, lamp posts, the villagers' posts), the ground levelled for them, the spawn plaza they share with the town, the villagers posted as NPCs while players are near (only where the village was really built), no rifts inside a village (random or `/rift`), and the quest registry the villagers give from (slay / gather / clear-dungeon objectives, rewards, repeatable and chained quests, quest dialogs built from the quests), each character's quest log (persisted, counted, `questLog`), and the client's quest tracker, the "!" / "?" markers and the wiki's Quests page. Use when the user mentions villages, the town, the spawn town or where players spawn, villagers, the village elder, hunter, farmer, innkeeper or watch captain, quests, quest givers, quest logs or trackers, bounties, "!" or "?" over NPCs, rifts opening in villages, or adding a quest, a villager or a kind of village.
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
`seed`, its centre (the middle of its square) and `floor_y`, the cell its
levelled ground rests in. `structureBlocks` / `structureBlocksInChunk` /
`structureFootprint` / `isCellInStructureClearing` handle it like a castle's;
`isCellKeptBareByStructure` lets wildflowers grow between the houses (only
the square, roads, buildings + a cell and lamp posts stay bare);
`isMultiChunkStructure` keeps tree canopies out of the whole footprint.

| File (`Villages/`) | Role |
| --- | --- |
| `VillageSpec.ts` | `IVillageSpec`: square half size, centrepiece (well / fountain) and its offset, market stalls (min, max), roads (how many of the four, half width), `max_extent`, `landmarks` (built first, nearest the square), weighted `buildings`, `max_buildings`, `residents` (`npc_type_id`, `chance`, `homes` — the prefabs they stand before), `lamp_spacing`, `keep_clear` (the town's spawn ground). |
| `village-layout.ts` | `planVillageLayout(spec, seed)` (pure) / `rollVillageLayout` (cached): square, roads, centrepiece, stalls, buildings, residents' posts, lamp posts, `bounds` — all in cells from the centre. |
| `village-frontages.ts`, `village-lots.ts` | Frontages: the square's four edges (doors must open onto the square — `doors`) and both sides of each road. `fillVillageFrontage` walks lots out from the square: each lot keeps its rolled building until it fits (fronts one cell back from the road, a cell or more between buildings, inside `max_extent`), re-rolling a few times only when nothing is left before the frontage's end. |
| `village-square.ts`, `village-lamps.ts` | The centrepiece, the stalls (on the square's edges facing in, never across a road's mouth or the kept-clear ground), the spots round the centrepiece for villagers without a home; lamp posts at the square's corners, either side of each road's mouth, and along the roads (never before a door, on a villager's spot or the kept-clear ground). |
| `village-building.ts`, `village-rect.ts` | A building's rect (prefab bounds cached per turn), its front direction, the post just before its door; rect helpers. |
| `village-site.ts` | `planVillageSite` (a rolled village: footprint starting in its chunk; every chunk under it buildable and its ground — as a castle sees it — rising at most the ground's `village_max_rise`; floor at the middle of that range), `planSpawnTown` (centre (0, 0), floor at the plaza's level), `villageSiteFootprint` (bounds + `VILLAGE_CLEARING_MARGIN`), `villageSiteSpanChunks`. |
| `village-blocks.ts` | Every block (prefabs on level ground, no foundations; oak fence + lantern lamp posts), each cell once; cached grouped per chunk. |
| `village-ground.ts` | Footprint test, `villageSurfaceAt` (GRAVEL square, DIRT roads), `isCellKeptBareByVillage`. |
| `village-residents.ts` | `villageResidentNpcs` (an NPC per post, id `<structure>_<cx>_<cz>_<i>`, feet on the floor), `villageCentrepieceCells`. |

**The generators** (`Terrain/ChunkTerrainGenerator/biomes/`): villages are
rolled per biome in `BIOME_STRUCTURE_CHANCES` (kinder land; never the dead
forest or mountains) and spaced like every structure; `village-sites.ts`
plans them on the biome ground. Chunk (0, 0) plans the **town**
(`planBiomeSpawnTown`; `planChunkStructures` returns it alone there), and
`planStructuresOverlappingChunk` finds it for any chunk it covers (the town
is left out of `structureSpanChunks`). `IBiomeStructureGround` gained
`village_max_rise` (biome_v2: `VILLAGE_MAX_RISE`; biome_v1: 0 — only
flat chunks at one level, so its villages are rare) and `spawnTownFloorY`.
On biome_v2 the hills give way under a village like a castle
(`castleHillScale`), `village-levelling.ts` levels its footprint to its
floor (`VILLAGE_LEVEL_BLEND`, from a tile's 3 × 3 neighbourhood:
`villagesAround`) and `village-surfaces.ts` lays its gravel and dirt over
the biome blend's patches.

**The town and the spawn.** `SPAWN_PLAZA_CHUNK_RADIUS` is 4: the plaza (flat,
treeless, plains) is the town's ground. Players appear in
`generateRandomSpawnLocation`'s area, x −4..4, z 0..8 — the town's
`keep_clear`, on the square south of the fountain (`centrepiece_offset`
[0, −7]). Nothing is built there (`biomes/villages.test.ts` holds it, both
generators, several seeds). Changing the plaza or the town moves only
ungenerated chunks: an existing world keeps its old spawn until it is
regenerated (its residents never appear — see below).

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
`VILLAGE_RIFT_MARGIN` of a village's footprint) is passed to
`findDungeonPortalSpot` / `findDungeonPortalSpotNear` (`TRiftGroundNear`) and
checked by `planDungeonPortalAt` for the arch, its approaches and its
arrival columns. An admin's `/rift` standing in a village is refused
`in_village` (`isInVillage`; phrased by `explain-admin-player-command-failure.ts`).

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
- **A kind of village:** a structure id, a definition with a `village`
  spec, chances in `BIOME_STRUCTURE_CHANCES` (appended to `STRUCTURE_ORDER`).
- New content reaches clients: raise the minimum client version
  (`client-versions`).

## Tests

Common `Quests/Quests.test.ts`, `Npcs/Npcs.test.ts` (quest givers, offered
replies), `GameState/Quests.test.ts` (taking, counting, handing in, giving
up, persistence, join), `Villages/Villages.test.ts` (layout rules: reach,
overlaps, doors onto the square or a road, stalls, residents, kept-clear
ground, blocks), `Terrain/ChunkTerrainGenerator/biomes/villages.test.ts`
(the town round spawn in both generators, spawn ground empty, villages
levelled, surfaced, treeless and wholly laid), `GameState/Villages.test.ts`
(villagers out and home, never where unbuilt; rifts never in or beside a
village; `/rift` refused); server `character-state-row-mapping.test.ts`;
client `quest-tracker-view.test.ts`, `npc-quest-marker.test.ts`, the wiki
stats tests.
