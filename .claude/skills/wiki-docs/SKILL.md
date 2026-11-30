---
name: wiki-docs
description: The in-client wiki at /docs in the Lorahworld client — registry-driven pages for items, spells, stats, skill trees, farming, crafting and potions, mobs, structures, dungeons, terrain generators, atmospheres and chat commands, per-entry anchors and cross-links, each article's sections and "On this page" index, the navigation registry, the generated sitemap.xml and robots.txt, the server-component constraint, and the live 3D mob previews. Use when the user mentions the wiki, /docs, documentation pages, a wiki page or entry, wiki stats, anchors, a table of contents or index, the sitemap or robots.txt, SEO, or documenting a new item/spell/stat/mob/generator/chat command.
---

# Wiki (`apps/lorahworld-client/src/app/docs/` + `components/docs/`)

`/docs` needs neither an account nor a game server (it sits outside the
`(authenticated)` route group) and is rendered from the shared registries
rather than hand-written prose — **adding a registry entry documents
itself**; adding a wiki *page* is a route under `app/docs/` plus an entry in
`components/docs/docs-navigation.ts` (rendered by both the sidebar and the
landing page).

| Page | Walks | Stats helper | Anchor |
| --- | --- | --- | --- |
| `/docs/items` | `ITEM_TYPES` — described by `use_action` (a melee weapon quotes the melee tuning, a spell focus inherits its spell's cost and damage or healing — per click when it carries a `secondary_spell_id`); shows stack size and the blocks that drop it; a bow quotes its draw time, damage, arrow speed and ammo, a hoe the ground it tills, seeds the crop they sow (its soil and how soon it ripens), a growing block its stage count; every item lists the mobs that carry it ("Carried by") and the harvests that yield it ("Harvested from"), and a farming item links to its entry on `/docs/farming`; a spell focus shows its form (staff or wand) and its own spells' cost, cooldown, recast and power as they come out through it, a grimoire the spell and skill it teaches ("Teaches"), a light source (an item with a `held_light`, the torch — badged "Light source") its reach and flicker, and every item the loot tables that may hold it ("Found in": the chance a chest holds at least one, picks included); a block found in the trees (the bee hive, the bird's nest) lists each tree kind's chance ("Found wild"), and the nest the birds that roost at it ("Roosting birds") | `item-wiki-stats.ts` (barrel over `block-item-`, `item-use-action-`, `spell-focus-`, `grimoire-wiki-stats.ts`), `tree-dweller-wiki-stats.ts`, `nest-wiki-stats.ts`, `bow-wiki-stats.ts`, `mob-loot-wiki-stats.ts`, `farming-item-wiki-stats.ts`, `loot-wiki-stats.ts`, `held-light-wiki-stats.ts` | `#item-<id>` |
| `/docs/spells` | `SPELLS` — stats per `effect` kind (`describeSpellPower` / `describeSpellEffect`: damage or healing on hit plus flight numbers, fan and arc for a projectile, the target for a self-heal or a heal over time), the school it trains, lists the items that cast each spell on either click — or, for a spell a school tree teaches, the weapons it binds to — by filtering the item registry, links the governing stat and the teaching skill (`findSkillTeachingSpell`, "Taught by"); every effect kind — buffs laid with strength and duration ("Lays:" chips to `/docs/effects`), an aura's radius, an area strike's target, range, radius and damage (and its pull), a cone's range and width, a zone's radius, duration and pulses, a barrage's count, radius and drop height, a storm step's path radius, a buffing orb passing through mobs, the recast — and a "Learned from the Grimoire of X" badge | `spell-wiki-stats.ts`, `spell-effect-wiki-stats.ts` (a switch over the kinds handing each to `spell-strike-wiki-stats.ts`, `spell-zone-wiki-stats.ts`, `projectile-wiki-stats.ts`, with the shared target / debuff / knockback rows in `spell-target-wiki-stats.ts`), `spell-power-wiki-stats.ts` (`describeSpellPower` / `describeSpellEffect`), `spell-wiki-links.ts`, `app/docs/spells/spell-wiki-entry.tsx` | `#spell-<id>` |
| `/docs/effects` | `STATUS_EFFECTS` (see the `magic` skill) — buffs and debuffs in their own sections: icon, description, who it is laid on, what its magnitude means (or "On or off"), and the spells that lay it with each one's strength and duration | `status-effect-wiki-stats.ts` | `#effect-<id>` |
| `/docs/stats` | `PLAYER_STATS` — base value, range, effect, and the spells a magic stat governs | `player-stat-wiki-stats.ts` | `#stat-<id>` |
| `/docs/skills` | The trees by category (`listSkillTreesInCategory`) — how each tree is trained (its `training` source's rate), its level curve, the points each row needs, and every skill's ranks, Passive / Ability badge (an ability links to its spell), per-rank effect or what the ability teaches and the weapon it binds to, prerequisite, and for a grimoire skill the book it is learned from ("Learned from", a "Needs the Grimoire" badge); the enchantment tree's per-second training rate | `skill-wiki-stats.ts`, `skill-training-wiki-stats.ts` (+ the client's `game/abilities/ability-summary.ts`) | `#skill-tree-<id>`, `#skill-<id>` |
| `/docs/farming` | `listFarmBlockDefinitions()` — per growing block its kind, stage names, base seconds per stage and first-to-last time at the base pace and at the fastest (`estimateFarmGrowthSeconds` with `getMaxFarmGrowthMultiplier`), each boost from its data, how it is sown (soil + the seed items, found by filtering the item registry for `plant`) or placed, and its harvest (drops, the botany modifier and skills scaling each, the double harvest cap, experience, what a break leaves); plus "getting started" cards: tilling (the `tilling.ts` constants; tilled soil's empty drop table), where the kit is found (block drop tables, mob loot, harvests — `listFarmingStarterItems`) and wild hives (each tree kind's `bee_hive_chance`, with the biomes growing it). A tree with `training: "harvesting"` quotes each farm block's `harvest.experience` on `/docs/skills` and links here (`skillTreeTrainingWikiLink`) | `farming-wiki-stats.ts`, `farm-growth-wiki-stats.ts`, `farm-harvest-wiki-stats.ts`, `farming-sources-wiki-stats.ts`, `farming-wiki-links.ts` | `#farming-<block_type lowercased>`, `#farming-tilling`, `#farming-wild-hives` |
| `/docs/fishing` | Fishing and swimming (prose with the physics' and the rod's numbers), a table of every catch's share per kind of water (`FISHING_WIKI_WATERS`: the shallows, deep water, cold water, deep by night — `getFishingCatchShares`), and an entry per catch (`listFishingCatches()`: kind, "Luck draws it up", what it brings up, experience, its shares, the item); items show the rod's rows and a "Fished up" row, and the fishing tree's `fishing` training quotes each catch's experience and links here (see `fishing`) | `fishing-wiki-stats.ts` | `#catch-<id, `_` as `-`>`; sections `#fishing-how-to`, `#fishing-catches` |
| `/docs/crafting` | How crafting works (B, a right click on a station, the touch menu; `CRAFTING_STATION_REACH`, `MAX_CRAFT_COUNT`), the stations (`listCraftingStationDefinitions()` and their blocks), every recipe by category (`listCraftingRecipesInCategory`: ingredients and output linked to the items, its station, the experience it trains), the material groups, and the potions (`listPotionDefinitions()`: a colour swatch, "Lays:" chips to `/docs/effects`, healing and mana, its brew) with the alchemy note (`MAX_EXTRA_POTION_CHANCE`); items show "Drinking it:", "Crafted from:" and "Used in:" chips, effects "Brewed into:" (an effect only a potion lays — water breathing — says so under "Laid by"), and the alchemy tree's `brewing` training quotes the brews' experience | `crafting-wiki-stats.ts`, `potion-wiki-stats.ts` | `#recipe-<id, `_` as `-`>`, `#station-<id>`, `#potion-<id>`, `#material-group-<id>`; sections `#stations`, `#recipes-<category>`, `#material-groups`, `#potions` |
| `/docs/mobs` | `MOB_TYPES` — with a live 3D turntable; a ranged mob shows its projectile instead of a melee range, a passive mob (an animal) its temperament and flee speed instead of any attack, a mob with no spawn weight says which structures it guards ("Spawns at") or, for a dungeon-only one, which dungeons hold it ("Lurks in"; `listDungeonOnlyMobTypes`) instead of a spawn share — and any other mob a dungeon holds lists them too ("Dungeons", `describeMobDungeons`) (quoted within its spawn light's pool, `getMobSpawnShare`, with a "Comes out" row — in the dark or by day); a mob with `loot` lists its drops, a mob with a `max_per_world` quotes its cap in the spawn share's hint, a mob with `variants` lists them with their shares ("Variants"), and a ground-bound mob (a `spawn_terrain`, the turkey) lists the biomes carpeted with its ground ("Spawns in") and has its spawn share quoted on that ground | `mob-wiki-stats.ts`, `mob-variant-wiki-stats.ts`, `mob-spawn-ground-wiki-stats.ts` | `#mob-<id>` |
| `/docs/people` | `listNpcTypes()` (see `npcs-and-dialog`) — the story's setting, how to talk, then each NPC: title, a "Tutorial guide" badge for one a talk step leads to, where they are found, how much they have to say, the step's title, the talking reach, what they wear and hold ("Wears and holds:") and what they give ("Gives:" — `give_items` replies and the grants of the steps their replies finish) | `npc-wiki-stats.ts` | `#npc-<id, `_` as `-`>`; section `#people-of-hollowmere` |
| `/docs/structures` | `listStructureDefinitions()` — garrison (linked to the mobs), trigger radius, respawn time, footprint, block counts (linked to the items) and the biomes that roll it from `BIOME_STRUCTURE_CHANCES`; the loot tables through the shared `loot-table-list.tsx` (entries and picks — "A grimoire 35% — one of 10"); then the map editor's prefabs (`listPrefabDefinitions()`: size and block counts, a seeded one's typical roll — `prefab-wiki-entry.tsx`, `block-count-chips.tsx`) | `structure-wiki-stats.ts`, `loot-wiki-stats.ts`, `loot-table-list.tsx`, `prefab-wiki-stats.ts` | `#structure-<id>`, `#loot-table-<id>`, `#prefabs`, `#prefab-<id>` |
| `/docs/dungeons` | `listDungeonTypeDefinitions()` — how rifts work, then per dungeon its kind (hand-drawn, rolled, or a rolled castle) and its layout's numbers (`dungeon-layout-wiki-stats.ts`: a castle's walls, moat, courtyards and throne room), its objective (every monster, or the boss), the map drawn as text (`dungeon-map-text.ts`; a castle's moat, drawbridge and throne marked), its monsters (`dungeon-monster-entries.ts`: bosses first, exact counts for a fixed map, roster shares for a rolled one, where they stand in a castle; linked to the mobs), its walls (block and height), its share of random rifts (`portal_weight`) and the hoard it leaves once cleared ("Hoard", linking to the "Hoards" section of each `hoard_loot` table and the dungeons leaving it) | `dungeon-wiki-stats.ts`, `dungeon-layout-wiki-stats.ts`, `dungeon-monster-entries.ts`, `dungeon-map-text.ts` | `#dungeon-<id, `_` as `-`>` |
| `/docs/terrain-generators` | `listTerrainGenerators()` (display name, description, tuning constants) plus a "Test world generators" section from `listTestWorldTerrainGenerators()` tagged "Test only" with TestWorlds registry stats | `terrain-generator-wiki-stats.ts` | `#terrain-generator-<id>` |
| `/docs/atmospheres` | `listAtmosphereTypeDefinitions()` (daylight cycle, sun and stars, possible weather and spell length, fog, day/night sky swatches) plus a "Weather conditions" section from `listWeatherConditionDefinitions()` | `atmosphere-wiki-stats.ts` | `#atmosphere-<id>`, `#weather-<id>` |
| `/docs/social` | Whispers and the player list (prose: `/msg` and its aliases, `/r`, Tab completion, the Tab list and the touch Players dialog — see `social`), then `listEmotes()` — each emote's icon (`game/emotes/emote-icons.ts`), its place in the emote menu, badges for on-the-move and looping, its command, how it plays, the chat line and range, and its aliases | `emote-wiki-stats.ts` | `#emote-<id>`; sections `#social-whispers`, `#social-players`, `#social-emotes` |
| `/docs/chat-commands` | The client's chat command registry (`CHAT_COMMANDS` in `game/chat/chat-commands/registry.ts`) through `listChatCommandHelp` — the same rows `/help` prints — split into "For everyone" and "For admins" by `adminOnly` (all of them, for every reader — unlike `/help`, which hides admin-only commands from non-admins); each card shows the usage (wrapping at `\|` via `components/game-server-chat/ArgumentChoices.tsx`, shared with the `/help` table), who can run it, the required/optional argument count and any aliases | `chat-command-wiki-stats.ts` | `#chat-command-<name>` |

Shared pieces: `docs-article-header.tsx`, `docs-sidebar-nav.tsx`, `wiki-link-chips.tsx` (a labelled row of cross-link chips),
`wiki-stat-list.tsx`, `stat-formatting.ts`, `description.ts`.

## Sections and the "On this page" index

Every article opens, under its header, with a `WikiContentsCard`
(`wiki-contents-card.tsx`, anchor `#contents`): a row per section — its title
linked to the section, then a chip per entry — and splits its entries into
`WikiSection`s (`wiki-section.tsx`: an `<h2>` with an anchor, an optional
description, and a "Back to contents ↑" link; `WikiContentsBackLink` alone
where a heading is a card, like a skill tree). Both are fed from the same
pure model in `wiki-contents.ts` — `IWikiSection<T>` (anchor, title,
entries), `groupWikiEntries` (split by key in the keys' order, empty keys
dropped), `wikiContentsGroup(section, toLink)` and `inPageWikiHref` /
`inPageWikiLink` (index chips link `#anchor`, not `/docs/page#anchor`) — so
the index and its headings never disagree.

| Page | Sections | Builder |
| --- | --- | --- |
| Items | By `ITEM_WIKI_CATEGORIES` (first match wins: weapons and bow ammo, staves and wands, grimoires, clothing, food, potions, tools and seeds, then blocks by their `material` — earth, stone, wood, foliage — and materials) | `item-wiki-categories.ts` (`#items-<category>`) |
| Spells | By school — the skill tree each spell trains, in tree registry order | `spell-wiki-sections.ts` (`#spell-school-<tree>`) |
| Skills | Categories as sections; the index has a row per tree, ability skills with their icons | `skill-wiki-contents.ts` (`#skills-<category>`) |
| Mobs | Monsters, animals, dungeon monsters (`listDungeonOnlyMobTypes`) | `mob-wiki-categories.ts` (`#mobs-<category>`) |
| Chat commands | For everyone, for admins | `listChatCommandWikiSections` (`#chat-commands-<audience>`) |
| Crafting | Stations, each recipe category, material groups, potions | `crafting-wiki-contents.ts` (`#recipes-<category>`) |
| Effects, stats, farming, structures, dungeons, terrain generators, atmospheres | Built in the page from its lists (buffs / debuffs, stats by category, getting started / crops and hives, structures / prefabs, dungeons / hoards, generators / test world generators, atmospheres / weather / the night sky) | — |

A section anchor must never equal an entry anchor on the same page
(`wiki-contents.test.ts` checks the builders): give sections their own
prefix (`items-`, not `item-`). A new article gets a contents card and
sections too; a new registry entry lands in its section and the index by
itself.

## Sitemap and robots.txt

`app/sitemap.ts` and `app/robots.ts` wrap `lib/site-indexing.ts`: the sitemap
lists the title screen plus every `DOCS_NAVIGATION` and `DOCS_TOOL_LINKS`
entry — a new wiki page is listed by itself — and robots.txt keeps crawlers
out of `PRIVATE_ROUTE_PREFIXES` (`/connect`, `/game/`, `/auth/`). Absolute
URLs come from `lib/config/SiteUrl.ts` (`SITE_URL`, default the production
origin, `http://localhost:4268` under `next dev`), read per request.

## Tool links

`DOCS_TOOL_LINKS` in `docs-navigation.ts` is the second, smaller list beside
`DOCS_NAVIGATION`: pages **outside** `/docs` that the wiki links out to
because, like the wiki, they need neither an account nor a game server —
today just the offline character editor
(`/offline-character-appearance-editor`). They share the
`DocsNavigationEntry` shape, so the sidebar renders them after a divider at
the end of the page list and the landing page renders them as cards under
"Try it yourself" (no entry count, since they document no registry).

## "Play now" button

`app/docs/layout.tsx` renders `docs-play-now-fab.tsx` (a client component
wrapping `@schemavaults/ui`'s `FloatingActionButton` in a `next/link`) on
every wiki page. `play-now-href.ts` decides the target: the connect form
(`authed_on_unauthed_redirect_uri` from the auth provider) when signed in or
when insecure dev uid auth is enabled, otherwise the auth provider's
`login_uri`. The signed-in user only exists in the browser's auth cache, so
the anchor carries `suppressHydrationWarning` — the label is constant and
only the href can differ between the server and first client render. The
FAB is `position="static"` inside the fixed link because the component's
`asChild` mode cannot wrap a Link (it hands Slot two children).

The chat commands page imports the client command registry into a server
component. That works because every command module is server-safe at load
time: the one store a command touches (`/portal`'s
`usePortalDestinationStore`, a `"use client"` module) is only read inside
`run`. Keep new commands that way — reach stores and the connection through
`run`, never at module load.

## Rules

- The docs pages are **server components**, and `cn` from `@schemavaults/ui` is a client-only export — compose plain class strings instead.
- Quote tuning from the registries and shared constants, never hard-code numbers in wiki text; that is what keeps a page true when a constant changes.
- Cross-link through the per-entry anchors above.
- **Link to the wiki from outside it only where the build has it.** The
  desktop app's static export leaves `app/docs` out (`desktop-app` skill):
  the title screen's link and the lobby sidebar's item are shown only where
  `isRouteInBuild("/docs")` (`lib/static-export/static-export-build.ts`) is
  true, and any new link from a game page must do the same.

## Mob previews

`mob-preview.tsx` dynamically imports the R3F `mob-preview-scene.tsx`, which
draws the game's own model from `game/world/mobs/mob-models.ts`, framed by
measuring its bounding box (`mob-preview-framing.ts`, the headshot trick).
A preview only holds a WebGL context while near the viewport, since browsers
cap contexts and the page draws one canvas per mob type. A mob type with
variants gets a row of buttons over its preview (`mob-preview-variant-picker.tsx`,
fed `listMobPreviewVariantOptions(definition)` by the page) that hands the
chosen `variant_id` to the model, so each coat can be tried on.
