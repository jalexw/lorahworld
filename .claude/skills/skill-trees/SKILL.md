---
name: skill-trees
description: Lorahworld's skill tree system — the registry of trees, skills and skill modifiers, per-tree experience and the level curve, one skill point per level, row unlocks and prerequisites, spending and resetting points, how experience is earned (today: arrows wounding mobs for the archery tree), per-character persistence in character_states.skills, the skillsUpdated event, the skills dialog (K), the level-up toast and points nudge, the wiki's /docs/skills page and the admin /xp command — plus the plan to give every magic school, stamina, strength and the rest a tree of their own. Use when the user mentions skill trees, skills, skill points, perks, talents, levelling up, experience/XP, the skills dialog, respec/reset, a skill modifier, or adding a skill or a new tree (a magic school, stamina, strength...). For the bow and arrow mechanics themselves see the `archery` skill.
---

# Skill trees

A **skill tree** is earned progression in one discipline: doing the thing
earns the tree experience, experience earns levels, every level is a point
to spend on the tree's skills, and each rank of a skill adds to a **skill
modifier** the simulation reads where that discipline is resolved. The
system is registry-driven and knows nothing about any one discipline:
archery is the first tree (see the `archery` skill for what its modifiers do
to a shot), and the intent is for **every magic school, stamina, strength
and so on to become a tree of its own** — see "Planned trees" below.

Skill trees are not the stat block (`player-stats`): stats are the
character's base numbers (from creation and gear) that scale everything;
trees are what a character has trained. The two compose — a school's tree
tunes that school's spells on top of the governing stat's scaling.

## Common (`packages/lorahworld-common/src/SkillTrees/`, `@lorahworld/common/SkillTrees`)

| File | Role |
| --- | --- |
| `SkillTreeId.ts`, `SkillId.ts` | The id lists (`skillTreeIds = ["archery"]`; the archery skills `steady_draw`, `honed_arrowheads`, `far_shot`, `fletchers_thrift`, `deadeye`, `sharpshooter`, `volley`) and `isSkillTreeId` / `isSkillId`. |
| `SkillModifier.ts` | `skillModifierIds` + `SKILL_MODIFIERS`: what a skill *does*, as a named number with a display name and a format (`formatSkillModifierValue`: "-30%", "+20%", "40%", "+2"). One global list: a modifier is named for what it tunes (`arrow_damage`), not for the tree that grants it. |
| `SkillDefinition.ts` | `SkillDefinition` (tree, name, description, `max_rank`, grid `tier` / `column`, optional `requires` another skill at a rank, `effect: { modifier, per_rank }`) and `SkillTreeDefinition` (name, description, `experience_source` — the sentence the dialog and wiki show for how the tree is trained —, `tier_point_requirements` — points spent in the tree before each row unlocks — and `column_count`). |
| `trees/archery.ts` | `ARCHERY_SKILL_TREE` and its seven skills: rows unlocking at 0 / 3 / 6 points, three columns (draw speed → Far Shot → Sharpshooter down the left, damage → Deadeye → Volley down the right, Fletcher's Thrift in the middle). One file per tree. |
| `skill-registry.ts` | `SKILL_TREES`, `SKILLS`, `getSkillTreeDefinition`, `listSkillTreeDefinitions`, `getSkillDefinition`, `listSkillsInTree`, `getSkillTreeTierCount`, `getSkillTreeMaxLevel` (every rank of every skill — 15 for archery — so a maxed tree has learned everything). |
| `SkillTreeProgress.ts` | The per-character record: `PlayerSkills` = tree id → `{ experience, ranks }` (zod: `createSkillTreeProgressSchema`, `createPlayerSkillsSchema`); an untrained tree is absent. `getSkillTreeProgress`, `getSkillRank`, `clonePlayerSkills`, `createEmptySkillTreeProgress`. |
| `skill-levels.ts` | Level L needs `25 · L(L+1)/2` experience in total (`SKILL_TREE_LEVEL_EXPERIENCE_STEP`), capped at the tree's max level; `getExperienceForSkillLevel`, `getSkillTreeLevel`, `getSkillTreeLevelProgress` (the dialog's bar). |
| `skill-points.ts` | One point per level. `checkSkillPointSpend` says why a spend is refused — `wrong_tree`, `max_rank`, `tier_locked`, `requires_skill`, then `no_points` (structural reasons first, so the dialog can show them before the player has points); `spendSkillPoint`, `resetSkillTreeRanks` (keeps the experience, refunds every point), `getSkillPointsSpent` / `getSkillPointsAvailable`, `getSkillTierPointRequirement`. |
| `skill-experience.ts` | `addSkillTreeExperience`, and the archery source's rate: `getMobHitExperience` (`SKILL_EXPERIENCE_PER_DAMAGE` per point of damage dealt to a *mob* plus `SKILL_EXPERIENCE_KILL_BONUS_FRACTION` of its max health on a kill — never players, so nobody farms a friend). |
| `skill-modifiers.ts` | `sumSkillModifiers(skills)`: each modifier's total over every learned rank **in every tree**, so any tree can grant any modifier and they stack. |

Tests: `SkillTrees/SkillTrees.test.ts`, `GameState/Archery.test.ts`
(experience, spending, reset, persistence), `GameState/AdminGrantSkillExperience.test.ts`.

**Reading modifiers.** Each discipline turns the totals into the numbers
it uses in one resolver next to its own code — `Archery/archery-modifiers.ts`
(`resolveArcheryModifiers`) for the bow — called by the simulation *and*
by the client wherever it mirrors the server (the bow's draw time). A new
skill that tunes an existing modifier needs no code at all.

## Game state, wire and persistence

- **State:** `player_skills` (uid → `PlayerSkills`), written on join from the
  persisted character and deleted on leave (`game-state-builder.ts`).
- **Simulation:** `GameState/simulation/apply-skill-actions.ts` is
  everything that writes it — `grantSkillExperience(opts, uid, tree_id, amount)`
  (called from the experience sources and the admin `/xp`),
  `resolveSpendSkillPoint`, `resolveResetSkillTree`. Each logs a
  `skillsUpdated` combat-log entry.
- **Experience today:** a projectile carries the tree it trains
  (`ServerProjectileState.skill_tree_id`); `simulate-projectiles.ts` grants a
  player owner `getMobHitExperience` for every hit on a mob. Arrows set it
  (`apply-bow-actions.ts`); nothing else does yet.
- **Wire:** `spendSkillPoint { tree_id, skill_id }` and
  `resetSkillTree { tree_id }` are world inputs (uid-stamped, queued like
  combat — see `socket-events`). `post-tick-broadcast.ts` turns the log into
  one deduplicated `skillsUpdated { skills }` **to that player only**, and
  sends joiners their snapshot the tick they arrive.
- **Persistence:** `character_states.skills` (jsonb, migration
  `00018-character-skills.ts`), carried by `PersistedCharacterState.skills`
  (null until a character first trains) through `player/player-persistence.ts`
  like the inventory and equipment. Adding a tree or skill needs no
  migration.
- **Ids are persisted — never rename or remove one.** The schema validates
  tree ids and skill ids against `skillTreeIds` / `skillIds`, and a
  character row that fails to validate is logged and the join proceeds
  *fresh* (inventory and all). Retiring an id needs a data migration that
  rewrites the saved rows first.

## Client (`apps/lorahworld-client/src/`)

| File | Role |
| --- | --- |
| `game/hooks/useHandleSkillEvents.ts` | `skillsUpdated` → `game/stores/useSkillsStore.ts` (`skills`, `synced`); a level crossed after the first snapshot (`findSkillTreeLevelUps`) plays `level_up` and toasts "<Tree> level N!". Mounted by `GameLogicProvider`; `useHandleWorldDeletedEvent` clears the store. |
| `game/skills/skill-tree-view.ts` | Pure view model for one tree: level, points, node states (`maxed` / `learnable` / `needs_points` / `locked`, with the lock reason from `checkSkillPointSpend`), current / next effect text, prerequisite edges and `getSkillNodeCenter`. `skill-level-ups.ts`: `findSkillTreeLevelUps`, `countUnspentSkillPoints` (every tree). |
| `game/hud/skills/SkillsDialog.tsx` | K (`game/controls/useSkillsKeyBindings.ts`) or Esc; one tab per tree once there is more than one (it opens on the first); learn = `spendSkillPoint`, "Reset" = `resetSkillTree`. While it is open (`game/stores/useSkillsOpenStore.ts`) movement, the other key bindings, mining and combat stand down. |
| `game/hud/skills/SkillTreePanel.tsx`, `SkillNodeCard.tsx`, `SkillTreeBranches.tsx` | A tree's header (level bar, points, `experience_source`) and its `tier × column` grid; the prerequisite lines are drawn behind cards with an opaque backing; colours are theme-aware (`dark:` variants). |
| `game/hud/skills/SkillPointsNudge.tsx` | The "N skill points to spend — press K" pill while any tree has unspent points. |
| `app/docs/skills/page.tsx` + `components/docs/skill-wiki-stats.ts` | The wiki page: every tree (how it is trained, level curve, row requirements) and every skill (ranks, per-rank effect, prerequisite), anchors `#skill-tree-<id>` / `#skill-<id>`. |
| `game/chat/chat-commands/commands/xp.ts` | Admin `/xp <tree> <amount> [player]` → `grantSkillExperience` (an acknowledged admin player command like `/heal`, resolved in the world by `simulation/apply-admin-grant-skill-experience.ts` through the same `grantSkillExperience`, so the player gets the toast and the points; see `worlds-and-admin`). |

## Planned trees

Every magic school, stamina, strength and the rest of the body's
disciplines are meant to become trees, each trained by doing the thing and
tuning it. The registry, schema, persistence, wire events, dialog tabs,
nudge, wiki and `/xp` already walk `skillTreeIds`, so each is mostly data;
what each needs beyond its `trees/<tree>.ts` is **an experience source**
and **the modifiers it tunes, read where the discipline is resolved**:

| Tree | Where experience could come from | What its modifiers would tune |
| --- | --- | --- |
| Fire, water, wind, earth magic (one tree each) | The school's spell projectiles hitting mobs — the same `skill_tree_id` plumbing arrows use, stamped in `apply-cast-spell.ts`. Map spell → tree as data on the spell (a `skill_tree_id` on `SpellDefinition`, or derived from its `governing_stat`), not a switch. | That school's spells: damage, mana cost, cooldown, projectile speed — applied in `resolveSpellCast` after the governing stat's scaling. |
| Life magic | Healing done: a grant where `healPlayer` / `healMob` actually restore health (`apply-healing.ts`) for the healing orb and mend — healing others, not only oneself, so it cannot be farmed alone. | Healing amount, mend's cost, the orb's speed. |
| Strength (melee — today's Attack stat) | Melee damage dealt to mobs in `apply-melee-attack.ts` (`getMobHitExperience` fits as is). | Melee damage, swing cooldown, reach, mining speed. |
| Stamina | Time spent sprinting (the sprint pool's drain in `player-stamina.ts`, run from the builder's movement step). | The sprint pool, its refill, maximum health. |

Groundwork to do as the trees arrive (each is a generalisation of something
archery-only today):

- **Experience rates per tree.** `SKILL_TREE_LEVEL_EXPERIENCE_STEP` and the
  per-damage rate are shared constants tuned for arrows; when trees need
  different pacing, add a field to `SkillTreeDefinition` (and per-source
  rates next to each source) rather than branching on the tree id.
- **A resolver per discipline.** Follow `resolveArcheryModifiers`: one pure
  function turning `sumSkillModifiers` into the multipliers that code uses,
  unit tested, used by the server and by any client code that predicts the
  result.
- **Stats vs trees.** Decide per tree whether ranks tune the discipline
  directly (the archery way) or raise a stat; if trees ever raise stats,
  do it through a modifier folded into the stat resolution in
  `PlayerStats/`, so the character sheet shows it.
- **The dialog at scale.** Tabs wrap; with a tree per school it should open
  on a tree with unspent points and may want grouping (magic / body).

## Recipes

**Add a skill to a tree:** its id in `SkillId.ts`, a `SkillDefinition` in
the tree's file (row, column, `requires`, `effect`). If it tunes a new
kind of thing, add a `SkillModifier` (id, display name, format) and read it
in the discipline's resolver. Keep the row requirements reachable: a row's
`tier_point_requirements` must be spendable from the rows above it. The
dialog, wiki and max level follow.

**Add a tree:** a `SkillTreeId`, a `trees/<tree>.ts` registered in
`skill-registry.ts` (`SKILL_TREES` and its skills in `SKILLS`), an
experience source that calls `grantSkillExperience` with it, and its
modifiers read where the discipline is resolved. Test the source in the
builder (like `GameState/Archery.test.ts`).

Rebuild the common package before testing the apps.
