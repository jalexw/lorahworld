---
name: magic
description: Lorahworld's magic beyond the projectile — status effects (haste, water walking, featherfall, barrier, stoneskin, empowered, clarity, concealed, lumen, flame ward, water breathing on players; bound, chilled, burning on mobs) and where each is read, the spell effect kinds (self buffs, party auras, the party heal, strikes round an aimed point or the caster — with knockback —, chain lightning leaping mob to mob, blink, growing crops, buffing projectiles, debuffs and life drain riding on a projectile), per-spell recasts, spell foci (staves and wands — quicker but softer), the arcane (Frieren-inspired: Zoltraak, Defensive Magic, Mana Concealment, Sorganeil, Catastravia, Judradjim), frost and enchantment schools, the schools' buffs and grimoire spells, grimoires (learning an advanced spell needs its book in the inventory), where grimoires and wands drop (dungeon hoard chests, castle treasure, evil wizards), the spellEffectPlayed event, the movement effects in client prediction, and the client's HUD status bar and visuals. Use when the user mentions buffs, debuffs, status effects, auras, party buffs, haste, water walking, walking on water, featherfall, barriers or shields, stoneskin, empowerment, clarity, mana concealment or stealth, light / lumen, binding, rooting, stuns, slows, freezing, burning, damage over time, area spells, lightning, chain lightning, knockback or repulse, blink or teleporting, life drain or lifesteal, flame ward or thorns, growing crops with magic, Frieren, Zoltraak, Sorganeil, Judradjim, Catastravia, Waldgose, wands, spell foci, grimoires, spell books, recast or per-spell cooldowns, or the hoard chest.
---

# Magic: status effects, spell kinds, wands and grimoires

Spells themselves (the registry, projectiles, mana and the cast cooldown)
are the `combat-and-mobs` skill; the school trees that teach them are
`skill-trees`. This is everything a spell can do besides fly and burst:
lay **status effects**, reach a **party**, strike **round a point**, and
be gated behind a **grimoire**.

## Status effects (`packages/lorahworld-common/src/StatusEffects/`, `@lorahworld/common/StatusEffects`)

A timed condition on a player (a buff) or a mob (a debuff), carried on the
entity's state with the server tick it wears off at.

| File | Role |
| --- | --- |
| `StatusEffectId.ts` | `statusEffectIds` — players: `haste`, `water_walking`, `featherfall`, `barrier`, `stoneskin`, `empowered`, `clarity`, `concealed`, `lumen`, `flame_ward`, `water_breathing` (laid only by its potion — see `crafting-and-potions`; every other player buff is laid by spells *and* potions); mobs: `bound`, `chilled`, `burning`. Sent to clients, never persisted. |
| `StatusEffectDefinition.ts`, `effects/player-buffs.ts`, `effects/mob-debuffs.ts`, `status-effect-registry.ts` | `STATUS_EFFECTS`: display name, description, `icon_path` (`/effects/<id>.png`), `target` (`player` / `mob`), `magnitude` (`{ format, label, default }` or null for on/off effects). `formatStatusEffectMagnitude` ("+35%", "-45%", "40", "6/s"), `listStatusEffectsFor(target)`. |
| `StatusEffectInstance.ts` | `statusEffectInstanceSchema`: `{ effect_id, expires_tick, magnitude?, source?, skill_tree_id? }` (active while the tick is below `expires_tick`; `source`/`skill_tree_id` credit a burn's damage). `statusEffectListSchema` (≤ `MAX_STATUS_EFFECTS_PER_ENTITY`). `IStatusEffectReading` / `TStatusEffectReadings`: the read helpers take a stored list or the lighter wire shape alike. |
| `StatusEffectGrant.ts` | `IStatusEffectGrant { effect_id, duration_seconds, magnitude? }` — what a spell lays. |
| `status-effect-instances.ts` | Pure list ops returning new lists (undefined once empty): `applyStatusEffect` (a second of the same effect **refreshes**: later expiry, stronger magnitude, newcomer's source), `findStatusEffect`, `hasStatusEffect`, `getStatusEffectMagnitude` (own, else the default, 0 without it), `removeStatusEffect`, `setStatusEffectMagnitude`, `pruneExpiredStatusEffects`, `getStatusEffectSecondsLeft`. |
| `movement-effects.ts` | `resolvePlayerMovementEffects(list)` → `IPlayerMovementEffects` (`physics/PlayerMovementEffects.ts`): haste's `speed_multiplier`, featherfall's `jump_multiplier` and `fall_gravity_multiplier` (`FEATHERFALL_FALL_GRAVITY_MULTIPLIER`), `water_walking`. |
| `combat-effects.ts` | `getOutgoingDamageMultiplier` (empowered), `getStatusDamageTakenMultiplier` (stoneskin, floored at `MIN_STATUS_DAMAGE_TAKEN_MULTIPLIER`), `absorbWithBarrier` (soaks a hit into the barrier's magnitude, gone once it breaks), `getManaRegenMultiplier` (clarity), `getFlameWardRetaliation` (+ `FLAME_WARD_BURN`), `isConcealed`, `isMobBound`, `getMobMovementMultiplier` (0 bound, `1 - chilled`). |

**Where each is read** (all server-side unless noted):

| Effect | Read in |
| --- | --- |
| `haste`, `featherfall`, `water_walking` | the movement step — `game-state-builder.ts` `updatePlayerPositions` passes `effects` to `stepPlayerMovement` (server) and the client's `useSyncLocalPlayerMovementEffects` sets them on the prediction engine (`IPhysicsEngine.setPlayerMovementEffects`), so prediction holds. Water walking wraps the collision (`physics/water/water-walking.ts`: open water's surface becomes terrain, no submersion — a walker cast under water is lifted to the surface). See `movement-physics`. |
| `barrier`, `stoneskin` | `simulation/apply-damage.ts` `damagePlayer`: after Defense and Hardy, × stoneskin, then the barrier soaks what it can; a hit soaked whole logs nothing. |
| `empowered`, `concealed` | `apply-damage.ts` `strikeFromPlayer`: a player's blow on anyone else is × empowered, and **ends their concealment**. `simulate-mobs.ts` `findAggroTarget` skips concealed players (a mob already after them loses them). |
| `clarity` | `game-state-builder.ts` `regenerateMana`. |
| `lumen` | client only (a light at the player's shoulder). |
| `water_breathing` | `simulation/apply-drowning.ts`: `breathesWater` steps the breath as if above water, so it refills and the player never drowns. |
| `flame_ward` | `simulate-mobs.ts`, right after a mob's melee `damagePlayer`: `status-effects/flame-ward.ts` `retaliateWithFlameWard` burns the attacker back (the ward's magnitude as damage from the ward's `source`, training its `skill_tree_id`, then `FLAME_WARD_BURN` — burning 4/s for 3 s). Ranged hits are not returned. |
| `bound`, `chilled` | `simulate-mobs.ts`: a bound mob decides nothing (no move, attack or flight); every mob's speed × `getMobMovementMultiplier`. |
| `burning` | `simulation/status-effects/advance-status-effects.ts`: every `BURN_INTERVAL_SECONDS` a burning mob takes `magnitude × interval` damage from the burn's `source`, training its `skill_tree_id`. |

**Laying and lapsing** (`GameState/simulation/status-effects/`): `grantPlayerStatusEffects` / `grantMobStatusEffects` turn grants into instances (duration × the caster's `duration_multiplier` → `expires_tick`), ignoring grants for the other kind of target; the player one returns the seconds laid (what trains enchantment). `advanceStatusEffects` (the builder's `advanceStatusEffects`, run first in the server's `sim.vitals`) prunes worn-off effects from players and mobs and lets burns bite. Death ends everything (the player state is rebuilt on respawn).

**Wire:** `playerStateUpdated.status_effects` (`{ effect_id, expires_tick, magnitude? }[]`, absent when none — `createPlayerStatusEffectWireSchema`) and `mobStateUpdated.status_effects` (effect ids). The client stores keep the list's identity while unchanged (`usePlayerStatesStore` `reuseStatusEffectsIfEqual`, `useMobsStore`).

## Spell effect kinds (`Combat/spells/SpellEffect.ts`, re-exported by `SpellDefinition.ts`)

Besides `projectile`, `self_heal`, `self_regen` and `flower_field`:

| Kind | Resolved by | Does |
| --- | --- | --- |
| `self_buff { effects }` | `simulation/spell-buff-effects.ts` `applySelfBuff` | Lays the grants on the caster. |
| `aura_buff { radius, effects }` | `applyAuraBuff` | Lays them on the caster and every living player within `radius` (`listPlayersInAura`, feet to feet). |
| `aura_heal { radius, heal_amount, duration_seconds }` | `applyAuraHeal` | Stacks the food regeneration on everyone in reach; refused (mana kept) when nobody in reach is hurt (`isAnyoneInAuraHurt`). |
| `area_strike { target, range, radius, damage, effects? }` | `simulation/spell-area-strike.ts` `resolveAreaStrike` | `target: "aim"` — `findAimedStrikePoint` casts the aim from the chest: the first mob it passes within `AREA_STRIKE_AIM_RADIUS` of, else the first wall or ground, within `range`, dropped to the floor below; `target: "caster"` — at the caster's feet. Every **mob** within `radius` (`listMobsInStrike`) takes the damage (stat- and skill-scaled), trains the school, and survivors get the debuffs — and, with `knockback`, are thrown that far back from the point (`simulation/mob-knockback.ts` `knockMobBack`: walked out in `KNOCKBACK_STEP_LENGTH` steps through `moveAlongTerrain`, so a wall stops it). Never wounds players. |
| `chain_strike { range, damage, jumps, jump_radius, falloff, effects? }` | `simulation/spell-chain-strike.ts` `resolveChainStrike` | `findChainStrikeFirstTarget`: the first mob along the aim within `range` (forgiving by `CHAIN_STRIKE_AIM_RADIUS`, stopped by walls); `planChainStrike` then leaps to the nearest unstruck mob within `jump_radius` of the last **in sight of it** (`hasLineOfSight`), up to `jumps` times. Each hit is `falloff` × the one before; XP and debuffs per hit. Logs `path` (cast origin, then each mob's centre). Refused (mana kept) with no mob along the aim. |
| `blink { distance }` | `simulation/spell-blink.ts` `resolveBlink` | `traceBlink` carries the caster's collision box (crouched if crouching, water walking honoured) level along the aim yaw in `BLINK_STEP_LENGTH` sub-steps of `stepBodyPosition` — so walls stop it short, steps are climbed and drops are left to fall from — then sets the position and zeroes velocity. The client's reconciliation snaps it (a full 9-block blink is past `TELEPORT_CORRECTION_DISTANCE`). Logs `path` [from, to] at chest height. |
| `grow_crops { radius, stages }` | `simulation/spell-grow-crops.ts` `growCropsAround` | Every growing block (crop, hive — `growth_progress` keys) within `radius` below its last stage moves on `stages` (`setWorldBlockGrowthStage`, a `blockUpdated` edit by the caster). Refused (mana kept) with nothing growable in reach (`listGrowableBlocksNear`). See `farming`. |

The "nothing to do" refusals (full health for a self heal, nobody hurt for an aura heal, no mob for a chain, nothing to grow) live in `simulation/spell-cast-gates.ts` `isSpellCastPointless`, checked before mana is spent.

Projectile impacts (`Combat/ServerProjectileState.ts` `projectileImpactSchema`, applied by `simulation/projectile-impact.ts`): `damage` may carry `effects` (debuffs laid on a mob it wounds but does not kill) and `drain` (a share of the health actually taken returned to the owner as healing — `drainToOwner`; it trains the school by the health restored, not the damage — Life Drain), and a `buff { effects }` impact flies **through mobs** to the first player (never its caster), training the school by the seconds laid. `getProjectileImpactAmount` reads damage or healing (0 for a buff).

Every non-projectile kind logs a `spellEffect` combat entry (spell, caster, position — the caster, or the struck point —, radius, targets, and for a spell that travels a `path` of up to 16 points) that the server broadcasts as **`spellEffectPlayed`** (`SocketEvents/AnnounceSpellEffectPlayedEvent.ts`) for clients to show.

**Durations** are stretched by the caster's `duration_multiplier`: the school's `spell_duration` skills (enchantment's Lasting Enchantments, frost's Lingering Frost) × the spell's governing stat's ratio (`apply-cast-spell.ts`).

**Recast** — `SpellDefinition.recast_seconds`: a per-spell cooldown on top of the shared `cooldown_seconds` (stored in `player_states[uid].spell_recast_ticks`, mirrored by `useCombatControls`' `spellRecastReadyAtMs`), so a 20 s buff never locks out every other spell. `getSpellRecastSeconds` (× the cooldown multipliers).

**Training:** buffs (any school) earn `getEnchantmentExperience(seconds laid)` (`SKILL_EXPERIENCE_PER_ENCHANTMENT_SECOND`, summed over every player reached); the enchantment tree's `training` is `player_enchanting`.

## Spell foci: staves and wands (`Inventory/item-spell-focus.ts`)

`ItemTypeDefinition.spell_focus: IItemSpellFocus { form, power_multiplier, cooldown_multiplier, mana_cost_multiplier }`. `STAFF_SPELL_FOCUS` is neutral; `WAND_SPELL_FOCUS` casts 30% quicker and 20% softer (mana per cast unchanged — a wand burns mana faster for a little more damage over time). `resolveSpellModifiers(skills, spell, focus)` / `getSpellManaCost` / `getSpellCooldownSeconds` / `getSpellRecastSeconds` take the focus; the server reads it off the casting slot's item, the client off the equipped item.

Wands (`Inventory/wand-item-types.ts`): the new schools' own — `mage_wand` (Zoltraak / Defensive Magic), `frost_wand` (Ice Shard / Frost Nova), `enchanter_wand` (Boon / Lumen), 3 ability slots (`SCHOOL_WAND_ABILITY_SLOT_COUNT`) — and a wand beside each old staff (`ember_wand`, `tide_wand`, `gale_wand`, `stone_wand`, `willow_wand`, casting the staff's own spells, 2 slots).

## The schools

| Tree / stat | Focus | Spells (own · taught · **grimoire**) |
| --- | --- | --- |
| `fire_magic` | fire staff, ember wand | fireball · ember volley, Inner Fire (empowered), meteor, Flame Ward (burns back melee attackers) · **Hellfire** (strike + burning) |
| `water_magic` | water staff, tide wand | waterball · water jet, Water Walking (party, 6), bubble barrage · **Maelstrom** (strike + chilled) |
| `wind_magic` | wind staff, gale wand | wind gust · zephyr dart, Feather Step, gale, Repulse (knockback round the caster), Chain Lightning (5 mobs) · **Waldgose** (tornado, binds 1.5 s) |
| `earth_magic` | earth staff, stone wand | rock blast · pebble spray, Stoneskin, boulder toss · **Earthquake** (round the caster) |
| `life_magic` | healing staff, willow wand | healing orb, mend · flower field, renewal, healing wave, Life Drain (drains half), Verdant Growth (grows crops) · **Sanctuary** (party heal) |
| `arcane_magic` (after Frieren) | mage's wand | Zoltraak, Defensive Magic (barrier 40) · Mana Concealment, Blink (9 blocks) · **Sorganeil** (binds 4 s), **Catastravia** (9 arrows of light), **Judradjim** (lightning) |
| `frost_magic` | frost wand | Ice Shard (chills), Frost Nova · Ice Lance, Glacial Prison (binds) · **Blizzard** |
| `enchantment` | enchanter's wand | Boon (hastes an ally), Lumen · Haste, Clarity (party mana), Aegis (party stoneskin) · **Wayfarer's Blessing** (party haste + water walking + featherfall) |

Every school tree has four rows (`tier_point_requirements: [0, 3, 6, 9]`); the old schools gained a buff on row 2 (column 1) and a grimoire spell on row 4. The later spells sit in free cells: Flame Ward, Repulse, Chain Lightning and Verdant Growth on row 4 beside the grimoire spell, Life Drain and Blink on row 3. The three new stats (`arcane_magic`, `frost_magic`, `enchantment`) govern their schools like the others (see `player-stats`).

## Grimoires

`Inventory/grimoire-item-types.ts`: one book per grimoire spell (`grimoire_<skill_id>`), `use_action: { kind: "study" }` (right click opens the skills dialog on its tree — `useSkillsOpenStore.openOnTree`; left click mines like any non-weapon). An ability skill names its book: `AbilitySkillDefinition.grimoire`. `checkSkillPointSpend(tree, progress, skill, { hasItem })` refuses with `needs_grimoire` (after the row and prerequisite reasons, before `no_points`) unless the book is carried; the server's `resolveSpendSkillPoint` reads the player's inventory, the skills dialog the inventory store (`buildSkillTreeView(..., { hasItem })`, the node's `grimoire` badge and lock reason). The book is **not used up**: a party can pass one round, and it is needed again only after a reset. `/loadout` maxes trees regardless. Lookups: `getSkillGrimoire`, `findSkillTaughtByGrimoire`, `listGrimoireSkills` (`SkillTrees/skill-grimoires.ts`).

**Where they drop:** `Structures/loot` gained `picks` (`ILootPick { label, item_type_ids, chance }`: one random item of the list — `rollLootPicks`) and `magic-loot.ts` (`GRIMOIRE_LOOT_PICK_ITEMS`, `WAND_LOOT_PICK_ITEMS`). The **dungeon hoard** — `IDungeonTypeDefinition.hoard_loot` (`dungeon_hoard`, the Demon King's `demon_king_hoard`): once a dungeon's objective is met a chest appears on `Dungeons/dungeon-hoard.ts`'s `dungeonHoardTile` (the walkable tile nearest the exit, at least `DUNGEON_HOARD_MIN_STEPS` away, clear of the arch's room, arrivals, braziers, monster posts and feature blocks), facing the rift, filled from a seed of the world id (`simulation/dungeon/dungeon-hoard-chest.ts`, an ephemeral edit by nobody, placed once) — always a grimoire. Castle treasure picks a wand (30%) and a grimoire (35%). Evil wizards now and then drop a mage's or ember wand, rarely the Grimoire of Hellfire; wraiths a gale wand.

## Client

| File | Role |
| --- | --- |
| `game/hooks/useSyncLocalPlayerMovementEffects.ts` | Pushes the local player's movement effects into the prediction engine whenever their effect list changes (and after `addPlayer`, in `useHandlePlayerMovedEvent`). |
| `game/controls/useCombatControls.ts` | The local cast gates take the equipped focus (`spell_focus`) and keep a per-spell recast map; right click on a grimoire opens the skills dialog on its tree (`useSkillsOpenStore.openOnTree`); a grimoire mines on left click (`canItemMine`). |
| `game/skills/skill-tree-view.ts`, `game/hud/skills/` | Grimoire skills locked until the book is carried (the dialog reads the inventory store), a "Grimoire" badge on the card. |
| `game/hud/status-effects/` | The HUD's status effect row in the player panel (`status-effect-bar.ts`, pure and tested: registry order, seconds left from `expires_tick` and the latest server tick, a blink in the last five seconds, a barrier's absorb left; `StatusEffectBar.tsx` re-renders only when a shown number changes). Above the bars on desktop, below them on touch. |
| icons and models | Spell icons from `game/world/textures/spell-sprites/` (one module per school, the barrel `spell-sprites.ts`), wands' from `wand-sprites.ts` (one shaft, six tips), grimoires' from `grimoire-sprites.ts` (one book, a 7×7 emblem each), status effects' from `effect-sprites.ts` (rendered into `public/effects/`) — all by `scripts/render-item-icons.ts` (re-running it rewrites the old PNGs with identical pixels but different bytes: restore those). Held models `game/items/WandModel.tsx` and `GrimoireModel.tsx`, palettes taken from the icons. |
| `game/hooks/useHandleSpellEffectEvents.ts`, `game/stores/useSpellEffectsStore.ts` | `spellEffectPlayed` (this world's only) queues a visual (capped) and plays its sound when the local player cast it, was reached or is within earshot. |
| `game/world/effects/spells/` | Mounted by `CombatEffectsRenderer`. `spell-effect-visuals.ts` (pure, tested): a style per spell — school colours, a default per effect kind (a sparkle for a self buff, an expanding ring for an aura) and the area strikes' own (`LightningVisual` — Judradjim's forking bolt from the sky —, `FlameEruptionVisual` — Hellfire —, `WhirlpoolVisual` — Maelstrom —, `TornadoVisual` — Waldgose —, `ShockwaveVisual` — Earthquake —, `FrostRingVisual` — Frost Nova —, `SnowfallVisual` — Blizzard) and the travelling spells' (`ChainBoltVisual` — Chain Lightning's bolt along the event's `path`, leap by leap, shaped by the pure `chain-bolt.ts` —, `BlinkVisual` — a ring and a collapsing sphere where the caster stood, a burst and a ring where they arrived); `spell-effect-plan.ts` carries the event's `path` onto the visual and adds a sparkle on every player an aura reached. Their sounds are `game/audio/spell-sound-effects.ts` and `spell-leap-sound-effects.ts` (`chain_zap`, `blink_pop`). |
| `game/world/effects/status/` | `status-effect-visuals.ts` (pure, tested): each effect's layers — the barrier's honeycomb shell (`barrier-shell-geometry.ts`, one draw call, fading as it soaks damage), lumen's mote with a `PooledPointLight`, haste's streaks, stoneskin's stones, empowered's embers, a flame ward's circling embers, clarity's motes, featherfall's feathers, water walking's ripples, concealment's shimmer; a mob's binding rings, frost and flames. `PlayerStatusEffectVisuals` rides `CharacterModel` in `PlayerRenderer` / `MultiPlayerRenderer` (hidden with the body in first person, lumen's light kept), `MobStatusEffectVisuals` in `Mob.tsx`; both select a string key of the effects so per-tick broadcasts never re-render. Materials come from `effects/shared/effect-materials.ts`, compiled by the shader warm-up — never a new program mid-game. `effect-visuals-mount.test.tsx` mounts every visual in a stand-in renderer. |
| wiki | `/docs/effects` (one entry per effect, the spells laying it), every effect kind on `/docs/spells`, foci and grimoires on `/docs/items`, grimoire skills on `/docs/skills`, loot picks and dungeon hoards — see `wiki-docs`. |

## Tests

Common: `StatusEffects/StatusEffects.test.ts` (registry, refresh, prune, barrier, resolvers; every effect laid by some spell), `physics/PlayerMovementEffects.test.ts` (haste, featherfall, water walking through `stepPlayerMovement` and the prediction engine), `GameState/MagicSpells.test.ts` (buffs, recast, wands, auras, Sanctuary, Frost Nova, Hellfire and its burn, Boon through a mob, chill and bind riders), `GameState/StatusEffectsInPlay.test.ts` (barrier, stoneskin, empowered, concealment, clarity, expiry, haste in the builder, bound and chilled mobs), `GameState/Grimoires.test.ts` (registry, the learn gate pure and in the world, loot), `GameState/MoreSpells.test.ts` (Blink against walls, Chain Lightning's leaps and line of sight, Repulse's knockback, Life Drain's healing, Verdant Growth, Flame Ward's retaliation), the hoard in `GameState/Dungeons.test.ts`, fixtures in `tests/magic-test-world.ts`. Server: `game-loop/GameTickMagic.test.ts`. Client: `skill-tree-view.test.ts` (grimoire lock), `held-ability.test.ts` (summaries of every kind), `chain-bolt.test.ts`, `spell-effect-plan.test.ts` (a path carried), `usePlayerStatesStore.test.ts`, `canItemMine.test.ts`.

## Recipes

**Add a status effect:** an id in `StatusEffectId.ts`, a definition in `effects/` (icon, target, magnitude), a read where it changes something (`combat-effects.ts` / `movement-effects.ts` and the simulation site; a movement one reaches prediction for free), an icon sprite, and its client visual. Lay it from a spell's `effects`.

**Add a buff, aura or strike spell:** a registry entry with the kind (and a `recast_seconds` for anything strong); the cast, the wire event and the wiki follow. Give it a visual on the client (see below).

**Gate a spell behind a grimoire:** a book in `grimoire-item-types.ts` (id in `ItemTypeId.ts`, an icon sprite and held model) and `grimoire: "<book id>"` on its ability skill; it joins the grimoire loot picks by being in `GRIMOIRE_ITEM_TYPE_IDS`.

**Add a wand:** an entry in `wand-item-types.ts` with `WAND_SPELL_FOCUS` and `ability_slots`, plus its icon palette and held-model palette; it joins `/loadout`, the loot picks and the wiki by existing.
