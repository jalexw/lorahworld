---
name: archery-and-skill-trees
description: Lorahworld's archery and skill trees — bows and consumable arrows, the server-timed bow draw and release, arrow projectiles that arc under gravity and drop back as pickups, goblin loot, the skill tree registry (the archery tree, its skills and modifiers), skill experience and levels, spending and resetting points, per-character skill persistence, the skills dialog (K), the bow draw/release animations and bow model, the first-person aim, the charge ring and the admin /xp command. Use when the user mentions bows, arrows, archery, drawing or loosing, ammo, arrow drop or arc, skill trees, skills, skill points, perks, levelling up, experience/XP, the skills dialog, or adding a bow, a skill, a skill modifier or a new skill tree.
---

# Archery & skill trees

Two registry-driven systems that meet at the bow: **archery** (bows, arrows,
the draw, arrow flight) and **skill trees** (experience earned by doing
something, levels, points spent on skills whose modifiers change how it is
done). Archery is the first — and so far only — tree; nothing in the skill
tree code knows about bows beyond the modifiers the archery tree lists.

## Skill trees (`packages/lorahworld-common/src/SkillTrees/`, `@lorahworld/common/SkillTrees`)

| File | Role |
| --- | --- |
| `SkillTreeId.ts`, `SkillId.ts` | The id lists (`skillTreeIds = ["archery"]`; the archery skills `steady_draw`, `honed_arrowheads`, `far_shot`, `fletchers_thrift`, `deadeye`, `sharpshooter`, `volley`). |
| `SkillModifier.ts` | `skillModifierIds` + `SKILL_MODIFIERS`: what a skill *does*, as a named number the simulation reads (`bow_draw_speed`, `arrow_damage`, `arrow_speed`, `arrow_drop_reduction`, `full_draw_damage`, `arrow_save_chance`, `volley_arrows`) with a display name and a format (`formatSkillModifierValue`: "-30%", "+20%", "+2"). |
| `SkillDefinition.ts` | `SkillDefinition` (tree, name, description, `max_rank`, grid `tier` / `column`, `requires` another skill's rank, `effect: { modifier, per_rank }`) and `SkillTreeDefinition` (name, `experience_source` text, `tier_point_requirements` — points spent in the tree before a row unlocks — and `column_count`). |
| `trees/archery.ts` | `ARCHERY_SKILL_TREE` and its skills: three rows unlocking at 0 / 3 / 6 points, three columns (draw speed → range → flat arcs down the left, damage → full-draw damage → volley down the right, Fletcher's Thrift in the middle). |
| `skill-registry.ts` | `SKILL_TREES`, `SKILLS`, `getSkillTreeDefinition`, `listSkillTreeDefinitions`, `getSkillDefinition`, `listSkillsInTree`, `getSkillTreeTierCount`, `getSkillTreeMaxLevel` (every rank of every skill: 15 for archery, so a maxed tree has learned everything). |
| `SkillTreeProgress.ts` | The per-player record: `PlayerSkills` = tree id → `{ experience, ranks }` (zod schemas `createSkillTreeProgressSchema` / `createPlayerSkillsSchema`), `getSkillTreeProgress`, `getSkillRank`, `clonePlayerSkills`. |
| `skill-levels.ts` | Levels from experience: level L needs `25 · L(L+1)/2` in total (`SKILL_TREE_LEVEL_EXPERIENCE_STEP`), capped at the tree's max level; `getSkillTreeLevelProgress` for the dialog's bar. |
| `skill-points.ts` | One point per level. `checkSkillPointSpend` says why a spend is refused (`wrong_tree`, `max_rank`, `tier_locked`, `requires_skill`, `no_points` — structural reasons first, so the dialog can show them before the player has points); `spendSkillPoint`, `resetSkillTreeRanks` (keeps the experience, refunds every point). |
| `skill-experience.ts` | How trees are trained: `getMobHitExperience` (1 per point of damage an arrow deals to a *mob*, a kill adds half the mob's max health — never players, so nobody farms a friend) and `addSkillTreeExperience`. |
| `skill-modifiers.ts` | `sumSkillModifiers(skills, tree)`: each modifier's total over the learned ranks. |

Tests: `SkillTrees/SkillTrees.test.ts`.

The state holds `player_skills` (uid → `PlayerSkills`, written on join from
the persisted character, deleted on leave). `GameState/simulation/apply-skill-actions.ts`
is everything that writes it: `grantSkillExperience` (from the projectile
simulation and the admin `/xp`), `resolveSpendSkillPoint`,
`resolveResetSkillTree`; each logs a `skillsUpdated` combat-log entry, which
`post-tick-broadcast.ts` turns into one deduplicated `skillsUpdated` event
**to that player only** (joiners are caught up with a snapshot the tick
they arrive). Wire requests: `spendSkillPoint { tree_id, skill_id }`,
`resetSkillTree { tree_id }` (world inputs, uid-stamped like combat).

**Persistence:** `character_states.skills` (jsonb, migration
`00018-character-skills.ts`), carried by `PersistedCharacterState.skills`
(null for a character that never trained) through
`player/player-persistence.ts` exactly like the inventory and equipment.

## Archery (`packages/lorahworld-common/src/Archery/`, `@lorahworld/common/Archery`)

| File | Role |
| --- | --- |
| `BowDefinition.ts`, `bows.ts` | `BOWS`: per bow the `draw_seconds` to full draw, `damage` and `arrow_speed` at full draw, and the `ammo_item_type_id` it shoots (`hunting_bow` 0.8 s / 16 / 34, `longbow` 1.3 s / 28 / 46, both `arrow`). |
| `archery-constants.ts` | `ARROW_GRAVITY` (9, lighter than the world's so shots read as arcs, not lobs), hit radius, lifetime, `BOW_MIN_DRAW_FRACTION` (a flick of the button does not shoot), the weakest shot's speed fraction, the volley's fan spread. |
| `archery-modifiers.ts` | `resolveArcheryModifiers(skills)`: the archery tree's modifier totals as the multipliers a shot uses (`NEUTRAL_ARCHERY_MODIFIERS` without skills). |
| `bow-shot.ts` | Pure shot math: `getBowDrawSeconds` (Steady Draw, floored), `getBowDrawFraction`, `canLooseAtDrawFraction`, `computeArrowShot` (damage and speed scaled by the draw, Honed Arrowheads, Far Shot, Deadeye at full draw; gravity cut by Sharpshooter; Volley's arrow count) and `getVolleyYawOffsets`. |
| `ammo.ts`, `bow-items.ts` | `findAmmoSlot` (the first stack of the bow's ammo), `getBowForItemType`. |

Tests: `Archery/Archery.test.ts`, `GameState/Archery.test.ts` (the whole
draw → release → flight → hit → experience → loot loop in the builder).

**Items.** `Inventory/archery-item-types.ts` (`ARCHERY_ITEM_TYPES`, spread
into `ITEM_TYPES`): the bows (stack of one, `use_action: { kind: "bow", bow_id }`
— gear, so they survive a resources-only death spill) and `arrow` (stack of
64, no use action: ammo is a resource). Icons are sprite recipes in the
client's `game/world/textures/archery-sprites.ts`, rendered by
`scripts/render-item-icons.ts`.

**The draw is timed by the server.** `startDrawingBow { inventory_slot }`
records `player_states[uid].bow_draw` (`bow_id`, slot, `started_tick`),
replacing any draw in progress; `releaseBow { fire, yaw, pitch }` clears it
and — when `fire` and the bow is still in that slot, the draw passed the
minimum and there is an arrow — measures the ticks drawn into a fraction
(`simulation/apply-bow-actions.ts`). The shot spends one arrow (unless
Fletcher's Thrift's roll, `opts.random`, keeps it) and looses
`computeArrowShot`'s arrows from `getPlayerProjectileOrigin` (the shared
chest-height origin a spell uses, `player-projectile-origin.ts`) along the
aim, fanned by the volley offsets. Only the first arrow of a shot carries
`drop_item_type_id` — and only if it was actually spent — so a volley or a
thrifty shot can never mint arrows.

**Arrow flight.** An arrow is a projectile (`projectileTypeIds` has
`arrow`) with a `gravity`, the `skill_tree_id` it trains and the
`drop_item_type_id` it leaves. `Combat/projectile-flight.ts` integrates it
exactly (`getProjectilePositionAt` = p + v·t − ½·g·t² on y), so the server's
per-tick steps and the client's extrapolation from the single
`projectileSpawned` event (which carries `gravity` when non-zero) agree.
`simulate-projectiles.ts` grants the owner experience when an arrow with a
`skill_tree_id` wounds a mob (`damageMob` returns what it dealt and whether
it killed), and an arrow striking terrain or a block drops its
`drop_item_type_id` where it landed (`origin: "projectile"`) for anyone to
pick up.

**Loot.** `MobTypeDefinition.loot` is a drop table (`Inventory/item-drops.ts`,
the same `IItemDropEntry` / `rollItemDrops` block drops use): goblins carry
arrows (75%, 2–5), sometimes a hunting bow (8%) or a longbow (2%) — the
game's natural source of both. `damageMob` fires
`ICombatSimulationOpts.onMobKilled`, which the builder wires to
`dropMobLoot` (`apply-mob-loot.ts`, drops with `origin: "loot"`).

## Client (`apps/lorahworld-client/src/`)

| File | Role |
| --- | --- |
| `game/archery/bow-draw-controller.ts` | The local draw: `begin` (refused without ammo — the "Out of arrows" toast — else sends `startDrawingBow`, plays `bow_draw` and holds the `bow_drawing` clip at `playbackRate = 1 / draw_seconds` with Steady Draw applied), `release` (sends `releaseBow` with the camera aim; plays `bow_release` + the release clip, or just lowers a draw too short to shoot), `cancel` (right click, a dialog opening, the pointer unlocking, death, the slot changing — watched per frame). Mirrors the server's timing so the charge ring, the string and the shot agree. |
| `game/archery/bow-draw-state.ts` | Pure: `getLocalBowDrawFraction`, `getBowStringPullFraction` (the string lags the raise), `getBowAimWeight` (up while drawn, held `BOW_RELEASE_HOLD_MS` after the shot, lowered over `BOW_AIM_LOWER_MS`). State in `stores/useLocalPlayerBowStore.ts`. |
| `game/items/bow/` | `BowModel.tsx` (limbs flexing with the pull, the string to the nock, the nocked arrow, a draw fist in first person; `computeBowPose` in `bow-geometry.ts` is the pure shape) reads `HeldBowDrawContext` every frame — the local draw (`local-held-bow-draw-source.ts`), or the editor's preview. In a third-person hand the aim slerps the bow upright in the character rig's frame, whatever angle the arm holds it at. `game/items/arrow/` is the arrow mesh and the held bundle. |
| `game/character/CharacterAnimations/clips/bow-drawing.ts`, `bow-release.ts` | **Upper-body clips** (`upperBody: true`): the legs keep playing the movement clip under them (`animation-layers.ts` / `animation-layer-pick.ts`, see `character-and-camera`), so an archer can walk while drawn. Solved as a push-pull: bow arm extended, string hand at the jaw, torso turned side-on. |
| `game/items/firstPersonHeldItemPose.ts` | The first-person bow aim (`bow: { aim }`): the hand comes in to arm's length beside the crosshair, the arrow lying parallel to the line of sight; `loose` kicks it. |
| `game/hooks/useCharacterRotationController.ts`, `useSprintFieldOfView.ts` | While aimed the character faces the camera (strafing under the upper-body clip); the view narrows gently as the string comes back (`bowDrawFieldOfView`). |
| `game/world/projectiles/ArrowProjectile.tsx` | The flying arrow, extrapolated along the exact arc and pointed along its velocity; `arrow_impact` effect. |
| `game/hud/archery/BowDrawIndicator.tsx` (+ `bow-draw-ring.ts`) | The charge ring around the crosshair and the arrow count while a bow is held. |
| `game/hud/skills/` | `SkillsDialog.tsx` (K, `useSkillsKeyBindings`; every other key binding and the mining controller stand down while it is open — `useSkillsOpenStore`), `SkillTreePanel.tsx` (level bar, points, the grid with `SkillTreeBranches.tsx` behind opaque-backed `SkillNodeCard.tsx`s), `SkillPointsNudge.tsx` (the "points to spend" pill). The view is the pure `game/skills/skill-tree-view.ts` (node states `maxed` / `learnable` / `needs_points` / `locked` with the lock reason). |
| `game/hooks/useHandleSkillEvents.ts` | `skillsUpdated` → `stores/useSkillsStore.ts`; a level crossed (`findSkillTreeLevelUps`) plays `level_up` and toasts "Archery level N!". |
| `components/character-editor/preview-bow-draw.ts` | The editor's "Drawing a Bow" / "Loosing an Arrow" previews drive the bow's string through the same context. |
| `app/docs/skills/page.tsx` | The wiki's skills page (every tree, row and skill from the registry); bows and mob loot rows on the item and mob pages. |

## Admin

`/xp <tree> <amount> [player]` (`grantSkillExperience`, an admin player
command like `/heal` — see `worlds-and-admin`) grants experience through the
same `grantSkillExperience`, so the player gets the toast and the points.
`/item hunting_bow`, `/item arrow 64` hand out gear.

## Recipes

**Add a bow:** a `BowId` + `BOWS` entry, an item in `archery-item-types.ts`
(`use_action: { kind: "bow", bow_id }`), a sprite recipe for its icon, a
`BOW_MODEL_SPECS` entry (limb length, radii, brace height, colours) and a
`HeldItemModel` line reusing `BowModel`; give it a grip in `HeldItemGrip.ts`
(the bows share `BOW_CARRY_POSE` / `BOW_FORWARD_TILT_RADIANS`) and a source
(a mob's `loot`).

**Add an ammo type:** an item, the bow's `ammo_item_type_id`, and — if it
flies differently — its own projectile type (model + impact, see
`combat-and-mobs`).

**Add a skill:** its id, a `SkillDefinition` in the tree's file (row,
column, `requires`, effect), and — for a new effect — a `SkillModifier`
read where the simulation applies it (for archery, `resolveArcheryModifiers`
and `computeArrowShot`). The dialog, the wiki and the max level follow.

**Add a skill tree:** a `SkillTreeId`, a `trees/<tree>.ts` registered in
`skill-registry.ts`, and a place that calls `grantSkillExperience` with it
(a projectile's `skill_tree_id`, or a new hook). The schema, persistence,
wire event, dialog tabs and `/xp` walk the registry.

Rebuild the common package before testing the apps.
