---
name: skill-trees
description: Lorahworld's skill tree system — the registry of trees (archery, swordsmanship, axemanship, fire/water/wind/earth/life magic, stamina, botany, alchemy), passive skills and ability skills, skill modifiers and how they are scoped per tree, per-tree experience and the level curve, one skill point per level, row unlocks and prerequisites, spending and resetting points, how each tree earns experience (mob hits, healing players, sprinting, harvesting, brewing), per-character persistence in character_states.skills, the skillsUpdated event, the skills dialog (K), the level-up toast and points nudge, the wiki's /docs/skills page and the admin /xp and /loadout commands — and weapon abilities: binding learned ability skills to a staff, a sword or a battleaxe in the inventory (setItemAbility, the abilities panel), switching between them with R (the ability bar), and the server's check that a cast or strike is the held weapon's. Use when the user mentions skill trees, skills, skill points, perks, talents, passives, abilities, binding a spell or technique to a weapon, ability slots, the ability bar, levelling up, experience/XP, the skills dialog, respec/reset, a skill modifier, or adding a skill, an ability or a new tree. For the bow and arrow mechanics themselves see the `archery` skill; for spells and strikes as combat see `combat-and-mobs`.
---

# Skill trees and weapon abilities

A **skill tree** is earned progression in one discipline: doing the thing
earns the tree experience, experience earns levels, every level is a point
to spend on the tree's skills. A skill is one of two kinds:

- **Passive** — each rank adds to a **skill modifier** the simulation reads
  where that discipline is resolved (archery's draw speed, a school's spell
  damage, the body's maximum health).
- **Ability** — one point teaches an ability (a spell for a staff, a
  technique for a sword) that the player **binds to a weapon of the tree**
  in their inventory and switches to with R.

The system is registry-driven and knows nothing about any one discipline.
Skill trees are not the stat block (`player-stats`): stats are the
character's base numbers that scale everything; trees are what a character
has trained. The two compose — a school's tree tunes that school's spells on
top of the governing stat's scaling.

## The trees

| Tree | Category | Trained by | Passives tune | Abilities (bound to) |
| --- | --- | --- | --- | --- |
| `archery` | weapons | arrows wounding mobs | the bow (see `archery`) | — |
| `swordsmanship` | weapons | sword strikes wounding mobs | sword strike damage, cooldown, reach | Thrust, Crushing Blow, Whirlwind (iron sword) |
| `axemanship` | weapons | battleaxe strikes wounding mobs | axe strike damage, cooldown, reach | Reaping Sweep, Sunder, Earthshaker (iron battleaxe) |
| `fire_magic`, `water_magic`, `wind_magic`, `earth_magic` | magic | the school's spells wounding mobs (and its buff's seconds) | the school's spell damage, mana cost, cooldown | two spells, a buff (Inner Fire, Water Walking, Feather Step, Stoneskin) and a **grimoire** spell each (the school's staff or wand); fire adds Flame Ward, Dragon's Breath and Wildfire, water Tidal Wave, wind Repulse, Chain Lightning and Storm Step, earth Fissure and Quicksand |
| `life_magic` | magic | health its spells restore to **players** (self included; healing a mob earns nothing) | life spell healing, mana cost, cooldown | Flower Field, Renewal, Healing Wave, Life Drain, Verdant Growth, Entangling Roots, Sacred Grove, **Sanctuary** (healing staff, willow wand) |
| `arcane_magic` | magic | arcane spells wounding mobs | arcane damage, mana cost, cooldown | Mana Concealment, Blink, Gravity Well, Starfall, **Sorganeil**, **Catastravia**, **Judradjim** (mage's wand) |
| `frost_magic` | magic | frost spells wounding mobs | frost damage, mana cost, cooldown, effect duration | Ice Lance, Glacial Prison, Hailstorm, **Blizzard** (frost wand) |
| `enchantment` | magic | seconds of enchantment laid on **players** (`player_enchanting`) | effect duration, mana cost, cooldown | Haste, Clarity, Aegis, Battle Hymn, **Wayfarer's Blessing** (enchanter's wand) |
| `stamina` | body | seconds spent sprinting | sprint pool, maximum health, food healing, damage taken | — (all passive) |
| `botany` | gathering | harvests (each farm block's `harvest.experience`: a ripe crop, a full bee hive — see `farming`) | crop, honey and seed yields, double-harvest chance | — (all passive) |
| `alchemy` | crafting | potions brewed (each potion recipe's `training.experience`, granted per craft by `simulation/apply-craft-item.ts` — see `crafting-and-potions`) | potion potency (health and mana restored) and duration when drunk, the chance a brew fills an extra flask (`Potions/alchemy-modifiers.ts`) | — (all passive) |
| `fishing` | gathering | catches reeled in (each catch's `experience`, granted by `simulation/fishing/apply-reel-fishing-line.ts` — see `fishing`) | the wait for a bite, how long a bite lasts, luck with rare fish and treasure, a second fish (`Fishing/fishing-modifiers.ts`) | — (all passive) |

Every school tree has the same shape: damage (healing) and mana on row 1, a
spell, the school's buff and a cooldown passive on row 2, the school's great
spell on row 3, and on row 4 (9 points) a spell **learned only from its
grimoire** — the book must be in the player's inventory when the point is
spent (bold above; see the `magic` skill for grimoires, buffs and wands).
Life magic also teaches Flower Field (a meadow of flowers round the caster,
see `combat-and-mobs`) between its two row-1 passives, needing nothing
before it; it heals no one, so it earns no experience.

## Common (`packages/lorahworld-common/src/SkillTrees/`, `@lorahworld/common/SkillTrees`)

| File | Role |
| --- | --- |
| `SkillTreeId.ts`, `SkillId.ts` | The id lists (tree order is the dialog's and wiki's order), `isSkillTreeId` / `isSkillId`, and `skillTreeCategoryIds` + `SKILL_TREE_CATEGORY_NAMES` (Weapons / Magic / Body / Gathering / Crafting). |
| `SkillModifier.ts` | `skillModifierIds` + `SKILL_MODIFIERS`: what a passive *does*, as a named number with a display name and a format (`formatSkillModifierValue`: "-30%", "+20%", "40%", "+2"). Named for what it tunes (`spell_damage`, `max_health`). Two kinds by how they are summed: **discipline modifiers** (`spell_*`, `melee_*`) are read from the granting tree only; **character modifiers** (the bow's, the body's) over every tree. |
| `SkillDefinition.ts` | `SkillDefinition` = `PassiveSkillDefinition` (`kind: "passive"`, `effect: { modifier, per_rank }`) \| `AbilitySkillDefinition` (`kind: "ability"`, `max_rank: 1`, `ability`); common fields: tree, name, description, grid `tier` / `column`, `requires`. `isAbilitySkill` / `isPassiveSkill`. `SkillTreeDefinition`: name, description, `category`, `training` (`mob_damage` / `player_healing` / `player_enchanting` / `sprinting` / `harvesting` / `brewing` / `fishing` — informational, the wiki quotes the rate), `experience_source` (the sentence the dialog and wiki show), `tier_point_requirements`, `column_count`. |
| `SkillAbility.ts` | `SkillAbility`: `{ kind: "spell", spell_id }` \| `{ kind: "melee_strike", strike_id }` — what an ability skill teaches, and what a weapon does on its own. |
| `trees/<tree>.ts` | One file per tree: its `SkillTreeDefinition` and skills (`archery.ts`, `swordsmanship.ts`, `axemanship.ts` — laid out like swordsmanship: damage and cooldown on row 1, a technique, the signature blow and reach on row 2, the great technique on row 3 —, `fire-magic.ts`, `water-magic.ts`, `wind-magic.ts`, `earth-magic.ts`, `life-magic.ts`, `stamina.ts`, `botany.ts`, `alchemy.ts`, `fishing.ts`). |
| `skill-registry.ts` | `SKILL_TREES`, `SKILLS`, `getSkillTreeDefinition`, `listSkillTreeDefinitions`, `listSkillTreesInCategory`, `getSkillDefinition`, `listSkillsInTree`, `listAbilitySkillsInTree`, `getSkillTreeTierCount`, `getSkillTreeMaxLevel` (every rank of every skill, so a maxed tree has learned everything). |
| `SkillTreeProgress.ts` | The per-character record: `PlayerSkills` = tree id → `{ experience, ranks }` (zod: `createSkillTreeProgressSchema`, `createPlayerSkillsSchema`); an untrained tree is absent. `getSkillTreeProgress`, `getSkillRank`, `clonePlayerSkills`, `createEmptySkillTreeProgress`. |
| `max-skill-trees.ts` | `createMaxedSkillTreeProgress` (a tree at its top level, every skill at its highest rank, experience past the cap kept) and `maxAllSkillTrees` — the admin `/loadout` command. |
| `skill-levels.ts` | Level L needs `25 · L(L+1)/2` experience in total (`SKILL_TREE_LEVEL_EXPERIENCE_STEP`), capped at the tree's max level; `getExperienceForSkillLevel`, `getSkillTreeLevel`, `getSkillTreeLevelProgress` (the dialog's bar). |
| `skill-points.ts` | One point per level. `checkSkillPointSpend(tree, progress, skill, { hasItem })` says why a spend is refused — `wrong_tree`, `max_rank`, `tier_locked`, `requires_skill`, `needs_grimoire` (an ability skill's `grimoire` not carried; `getSkillGrimoire`, and `skill-grimoires.ts`' `findSkillTaughtByGrimoire` / `listGrimoireSkills`), then `no_points`; `spendSkillPoint`, `resetSkillTreeRanks` (keeps the experience), `getSkillPointsSpent` / `getSkillPointsAvailable`, `getSkillTierPointRequirement`. Abilities are spent on like any skill. |
| `skill-experience.ts` | `addSkillTreeExperience` and every source's rate: `getMobHitExperience` (`SKILL_EXPERIENCE_PER_DAMAGE` per point dealt to a *mob* plus `SKILL_EXPERIENCE_KILL_BONUS_FRACTION` of its max health on a kill — never players), `getHealingExperience` (`SKILL_EXPERIENCE_PER_HEALING` per point restored), `getEnchantmentExperience` (`SKILL_EXPERIENCE_PER_ENCHANTMENT_SECOND` per second of buff laid on a player), `getSprintExperience` (`SPRINT_EXPERIENCE_PER_SECOND`, paid in `SPRINT_EXPERIENCE_GRANT_SECONDS` stretches). |
| `skill-modifiers.ts` | `sumSkillModifiers(skills, tree_id?)`: each modifier's total over the learned ranks of **passive** skills — over every tree, or over one tree when `tree_id` is given. |

Tests: `SkillTrees/SkillTrees.test.ts` (registry invariants for every tree:
grid, prerequisites, reachable rows, ability skills have a weapon and teach
their own tree's spell or strike), `GameState/Archery.test.ts`,
`GameState/SkillAbilities.test.ts`, `GameState/AdminGrantSkillExperience.test.ts`.

**Reading modifiers.** Each discipline turns the totals into the numbers it
uses in one resolver next to its own code, called by the simulation *and*
by the client wherever it mirrors the server:

| Resolver | Sums | Used by |
| --- | --- | --- |
| `Archery/archery-modifiers.ts` `resolveArcheryModifiers` | every tree | the shot; the client's draw time |
| `Combat/spell-modifiers.ts` `resolveSpellModifiers(skills, spell)` (+ `getSpellManaCost`, `getSpellCooldownSeconds`) | the spell's `skill_tree_id` | `apply-cast-spell.ts` / `spell-effects.ts`; the client's mana and cooldown gate |
| `Combat/melee-modifiers.ts` `resolveMeleeStrike(strike_id, skills)` | the strike's `skill_tree_id` (a plain swing has none, never tuned) | `apply-melee-attack.ts`; the client's swing cooldown |
| `PlayerStats/body-modifiers.ts` `resolveBodyModifiers` | every tree | max health (`simulation/player-vitals.ts`), the sprint pool (`player-stamina.ts`, reaches prediction as `max_stamina`), `damagePlayer`, eating |
| `Potions/alchemy-modifiers.ts` `resolveAlchemyModifiers` | every tree | a drunk potion's potency and duration (`simulation/apply-drink-potion.ts`), a brew's extra potion (`simulation/apply-craft-item.ts`) |
| `Farming/harvest-modifiers.ts` `resolveHarvestModifiers` | every tree | a harvest's yields and double-harvest chance (`simulation/harvest-farm-block.ts`, right-click harvests and breaking a ripe crop or full hive alike) |
| `Fishing/fishing-modifiers.ts` `resolveFishingModifiers` | every tree | a cast's bite waits and window (`simulation/fishing/`), a reel's catch luck and second fish |

Multipliers are clamped (`MIN_SPELL_MANA_COST_MULTIPLIER`,
`MIN_SPELL_COOLDOWN_MULTIPLIER`, `MIN_MELEE_COOLDOWN_MULTIPLIER`,
`MIN_DAMAGE_TAKEN_MULTIPLIER`). A new skill that tunes an existing modifier
needs no code at all.

## Weapon abilities (`packages/lorahworld-common/src/ItemAbilities/`, `@lorahworld/common/ItemAbilities`)

A weapon that can be taught abilities has `ability_slots: { tree_id, count }`
on its item type (`Inventory/item-ability-slots.ts`; the five staves, the
iron sword, the iron battleaxe and the elemental wands, `count` 2; the
mage's, frost and enchanter's wands 3; `MAX_ITEM_ABILITY_SLOTS` 4). What a stack has bound is
`IInventoryItem.abilities` (skill ids, packed in slot order) — it rides on
the stack, so it is persisted with the inventory, travels through throws,
death spills and pickups (`Inventory/item-attributes.ts`: stacks merge only
with matching dye and abilities, and dropped items keep both), and a weapon
handed to someone else keeps its bindings, usable only for what they have
learned.

| File | Role |
| --- | --- |
| `item-ability-options.ts` | `getItemInnateAbility` (the weapon's own: a focus's `spell_id`, a melee weapon's `strike_id` or `swing`), `getItemAbilitySlots`, `getItemBoundAbilitySkills` (only ability skills of the weapon's tree, within its count — never trusts the stack), `isAbilitySkillLearned`, `listItemAbilityOptions(item, skills)` (own first, then each bound one marked `learned`), and the server's gates `canItemCastSpell` (own left/right-click spell or a learned bound one) / `canItemMakeStrike`. |
| `item-ability-binding.ts` | `checkItemAbilityBinding` (`no_ability_slots`, `slot_out_of_range`, `not_an_ability`, `wrong_tree`, `not_learned`; clearing always allowed), `placeAbilityInSlots` (packed; binding one already on the weapon moves it), `setItemAbility` (the new stack, or null when refused or unchanged). |
| `item-ability-selection.ts` | `resolveItemAbilityIndex` (the selection, falling back to the first usable option) and `cycleItemAbilityIndex` (skips unlearned options). |
| `describe-skill-ability.ts` | `describeSkillAbility` — the ability's name, icon and blurb from the spell or strike registry. |
| `ability-weapon-kit.ts` | `listAbilityWeaponItemTypeIds` (every item type with `ability_slots`, registry order), `getMasteredItemAbilities` (the tree's deepest-row abilities that fit the weapon's slots — the sword gets Crushing Blow + Whirlwind, the battleaxe Sunder + Earthshaker), `createAbilityWeaponKit` — what `/loadout` hands out, so a new ability weapon joins it by existing. |

**Using an ability.** The client sends the ability with the weapon's slot:
`castSpell { spell_id, inventory_slot }` and `meleeAttack { inventory_slot,
strike_id }`. The server resolves the cast only if `canItemCastSpell`
(`apply-cast-spell.ts`) and the strike only if `canItemMakeStrike`
(`simulation/melee-strike-source.ts`; a `meleeAttack` naming no slot is a
plain `swing`). Which option is *selected* is the client's alone.

**Binding.** `setItemAbility { inventory_slot, ability_slot, skill_id | null }`
is a world input (uid-stamped, action queue, see `socket-events`) resolved by
`simulation/apply-item-abilities.ts` (`resolveSetItemAbility`), answered with
the owner's `inventoryUpdated`. Menus work for the dead too.

## Game state, wire and persistence

- **State:** `player_skills` (uid → `PlayerSkills`), written on join from the
  persisted character and deleted on leave (`GameState/player-lifecycle/`).
  `player_states[uid].sprint_training_seconds` banks sprinting between
  stamina grants.
- **Simulation:** `GameState/simulation/apply-skill-actions.ts` writes
  progress — `grantSkillExperience(opts, uid, tree_id, amount)`,
  `resolveSpendSkillPoint` (reading the player's inventory for a grimoire),
  `resolveResetSkillTree` — logging `skillsUpdated`;
  a change of ranks refreshes `max_health` on the spot
  (`player-vitals.ts` `refreshPlayerMaxHealth`: a higher maximum keeps the
  health that was missing).
- **Experience sources:** a projectile carries the tree it trains
  (`ServerProjectileState.skill_tree_id`, stamped from the bow or the
  spell's `skill_tree_id`); `simulate-projectiles.ts` grants mob-hit
  experience for damage and healing experience for a heal landing on a
  player. `apply-melee-attack.ts` grants the strike's tree for each mob hit (a sword's swordsmanship, a battleaxe's axemanship; a stick's or stone axe's plain swing trains nothing);
  `spell-effects.ts` grants life magic for a mend (what it restored) and a
  renewal (what it will restore, up to the missing health) at cast.
  `apply-stamina-training.ts` (`trainSprintStamina`) banks the sprinting
  seconds the builder's movement step reports. `harvest-farm-block.ts`
  (`payOutFarmHarvest`) grants `botany` each harvest's experience, and
  `apply-craft-item.ts` grants a recipe's `training` tree (alchemy, for a
  brew) its experience per craft.
- **Wire:** `spendSkillPoint { tree_id, skill_id }`, `resetSkillTree { tree_id }`
  and `setItemAbility` are world inputs. `post-tick-broadcast/broadcast-skills.ts` turns the
  log into one deduplicated `skillsUpdated { skills }` **to that player
  only**, and sends joiners their snapshot the tick they arrive.
- **Persistence:** `character_states.skills` (jsonb, migration
  `00018-character-skills.ts`) via `PersistedCharacterState.skills`; bound
  abilities are part of the inventory's jsonb. Adding a tree, skill or
  ability needs no migration.
- **Ids are persisted — never rename or remove one.** The schemas validate
  tree ids and skill ids (in progress *and* on item stacks) against the id
  lists, and a character row that fails to validate is logged and the join
  proceeds *fresh* (inventory and all). Retiring an id needs a data
  migration that rewrites the saved rows first.

## Client (`apps/lorahworld-client/src/`)

| File | Role |
| --- | --- |
| `game/hooks/useHandleSkillEvents.ts` | `skillsUpdated` → `game/stores/useSkillsStore.ts`; a level crossed after the first snapshot (`findSkillTreeLevelUps`) plays `level_up` and toasts. |
| `game/skills/skill-tree-view.ts` | Pure view model for one tree (`buildSkillTreeView(tree, progress, { hasItem })`): level, points, node states (`maxed` / `learnable` / `needs_points` / `locked`, with the lock reason — a grimoire not carried names the book and where books are found), a grimoire skill's `grimoire` (the book and whether it is carried — the card's badge), current / next effect text, for an ability node what it teaches (`ability`: name, icon, one-line numbers, the weapon it goes on), prerequisite edges. `skill-level-ups.ts`: `findSkillTreeLevelUps`, `countUnspentSkillPoints`, `pickSkillTreeToOpen`. |
| `game/hud/skills/SkillsDialog.tsx` | K or Esc; one row of tree tabs per category, each showing its unspent points; opens on a tree with points to spend, or on the tree it was asked to (`useSkillsOpenStore.openOnTree` — a grimoire's right click). Learn = `spendSkillPoint`, "Reset" = `resetSkillTree`. While it is open (`useSkillsOpenStore`) movement, other key bindings, mining and combat stand down. `SkillTreePanel.tsx`, `SkillNodeCard.tsx` (ability nodes badged "Ability" with the spell's or strike's icon and numbers; "Learned" instead of "Mastered"), `SkillTreeBranches.tsx`, `SkillPointsNudge.tsx`. |
| `game/abilities/ability-summary.ts` | Pure: `summarizeAbility` / `describeAbilityStats` ("30 mana · 1.2 s · 3 × 12 damage"), `listAbilityWeaponNames`, `formatWeaponList` — shared by the dialog, the abilities panel and the wiki. |
| `game/abilities/held-ability.ts` | Pure: `resolveHeldAbilities(item, skills, selected)` — the held weapon's options and the one left click uses — and `nextHeldAbilityIndex` for R. |
| `game/stores/useItemAbilitySelectionStore.ts` | The client's choice per weapon (item id → option index). |
| `game/controls/useAbilityKeyBindings.ts` | R cycles the held weapon's abilities (Shift+R backwards). |
| `game/hud/abilities/AbilityBar.tsx` | Above the hotbar while a weapon with ability slots is held: its own ability and each bound one (selected highlighted, unlearned dimmed, empty slots dashed), the right-click spell, the R hint; clicking selects. |
| `game/controls/useCombatControls.ts` | Left click casts the selected spell / makes the selected strike, naming the slot; the local mana and cooldown gates use the school's and the tree's modifiers. |
| `game/abilities/item-abilities-panel-view.ts` + `game/hud/inventory/InventoryAbilitiesPanel.tsx` | The inventory menu's abilities panel: the picked-up weapon (else the held one) — its own ability, its slots (Remove), the tree's learned abilities (Bind into the first free slot), and what is still to learn. Sends `setItemAbility`. |
| `app/docs/skills/page.tsx` + `components/docs/skill-wiki-stats.ts` | The wiki page, grouped by category: every tree (its training rate, level curve, row requirements) and every skill (Passive / Ability badge, per-rank effect or what it teaches and where it binds, prerequisite), anchors `#skill-tree-<id>` / `#skill-<id>`. Spells taught by a skill link back ("Taught by") from `/docs/spells`; weapons list their ability slots on `/docs/items`. |
| `game/chat/chat-commands/commands/xp.ts` | Admin `/xp <tree> <amount> [player]` → `grantSkillExperience` (see `worlds-and-admin`). |
| `game/chat/chat-commands/commands/loadout.ts` | Admin `/loadout [player]` → `grantLoadout`: every tree maxed (`maxAllSkillTrees`) and one of each ability weapon, abilities bound (`createAbilityWeaponKit`), resolved by `simulation/apply-admin-grant-loadout.ts` (see `worlds-and-admin`). |

## Ideas not built yet

- **Ability ranks.** Abilities are one point; a later rank could scale its
  spell or strike (a field on the ability, read in the cast).
- **Per-ability cooldowns.** Every spell shares `cast_ready_tick` and every
  strike `melee_ready_tick`, so a long technique delays the next slash.
- **Stamina refill / drain skills** need the modifier plumbed into client
  prediction the way `max_stamina` is (today only the pool size is).
- **Bow abilities** (a charged shot, a trick arrow) would give the bows
  `ability_slots` and the release an ability id.
- **Strength / unarmed** and other body trees; strikes with stamina costs.

## Recipes

**Add a passive skill:** its id in `SkillId.ts` (never reuse or remove
one), a `kind: "passive"` entry in the tree's file (row, column, `requires`,
`effect`). If it tunes a new kind of thing, add a `SkillModifier` and read
it in the discipline's resolver (per tree for a discipline modifier, over
every tree for a character one). Keep the row requirements reachable: a
row's `tier_point_requirements` must be spendable from the rows above it.

**Add an ability skill:** the spell (in its school's `Combat/spells/*.ts`,
with the school's `skill_tree_id` and an icon — a sprite in
`game/world/textures/spell-sprites.ts`, re-run
`scripts/render-item-icons.ts`) or the strike (`Combat/MeleeStrike.ts` plus
a sprite in `strike-sprites.ts`); then a `kind: "ability"` skill with
`max_rank: 1` and `ability: { kind: "spell", spell_id }` or
`{ kind: "melee_strike", strike_id }`. Any weapon whose `ability_slots`
names the tree can hold it — nothing else to wire: binding, the ability
bar, the server's gate, the dialog and the wiki follow.

**Give a weapon ability slots:** `ability_slots: { tree_id, count }` on its
item type (the tree must have abilities of the kind the weapon uses — spells
for a spell focus, strikes for a melee weapon).

**Add a tree:** a `SkillTreeId`, a `trees/<tree>.ts` (with `category`,
`training`, `experience_source`) registered in `skill-registry.ts`, an
experience source that calls `grantSkillExperience` with it where the
discipline is resolved, and its modifiers read there. Test the source in
the builder (like `GameState/SkillAbilities.test.ts`); update the client's
`/xp` test (it lists the trees).

Rebuild the common package before testing the apps.
