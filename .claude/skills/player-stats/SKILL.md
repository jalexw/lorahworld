---
name: player-stats
description: How Lorahworld's player stats system works (attack, defense, speed, stamina, fire/water/wind/earth/life magic) and the step-by-step recipe for adding a new stat, wiring a stat into the simulation, or giving a spell a governing stat. Use when the user mentions stats, a stat block, stat modifiers, character sheet rows, "governed by", scaling damage/speed/health by a stat, or adding a new stat or magic school.
---

# Player stats

Every character carries one stat block. The system is registry-driven, like
items, spells and mobs: a stat is **data** in `packages/lorahworld-common`,
and everything else (schema, defaults, wire event, character sheet, wiki)
walks the registry. A stat only *does* something once a modifier formula
reads it at a simulation site.

Stats are the character's base numbers; **skill trees** (the `skill-trees`
skill) are what the character has trained, and each magic school, stamina,
strength and so on is planned to get a tree that tunes its discipline on top
of the stat's scaling.

## Where things live

All paths are under `packages/lorahworld-common/src/` unless noted.

| Piece | File | Role |
| --- | --- | --- |
| Stat ids | `PlayerStats/PlayerStatId.ts` | `playerStatIds` const array, `PlayerStatId` type, `isPlayerStatId` |
| Definition shape | `PlayerStats/PlayerStatDefinition.ts` | `display_name`, `description`, `category` (`combat` / `body` / `magic`), `base_value` |
| Registry | `PlayerStats/player-stat-registry.ts` | `PLAYER_STATS`, `PLAYER_STAT_BASE_VALUE` (10), `PLAYER_STAT_MIN_VALUE` (1), `PLAYER_STAT_MAX_VALUE` (100), `getPlayerStatDefinition`, `listPlayerStatDefinitions` |
| Schema + defaults | `PlayerStats/PlayerStatsSchema.ts` | `createPlayerStatsSchema(z)` (strict, built from the id list), `createDefaultPlayerStats()`, `clampPlayerStatValue`, `PlayerStats` type |
| Modifier formulas | `PlayerStats/stat-modifiers.ts` | Pure functions: `getPlayerStatRatio`, `scaleMeleeDamage`, `scaleSpellDamage`, `scaleSpellHealing`, `mitigateDamageByDefense`, `getMovementSpeedMultiplier`, `scaleMaxHealth`, `scaleMaxStamina` |
| Public exports | `PlayerStats/index.ts` | Consumed as `@lorahworld/common/PlayerStats` (export mapped in the package's `package.json`) |
| Tests | `PlayerStats/PlayerStats.test.ts` | Registry invariants, schema, formulas |
| Game state | `GameState/game-state-schema.ts` | `player_stats: Record<uid, PlayerStats>` |
| Lifecycle | `GameState/player-lifecycle/`, `GameState/simulation/step-player-movements.ts` | Seeded with defaults on join (`joinPlayer`, the builder's `joinGame`), deleted on leave (`removePlayer`), read by the builder's `getPlayerStats(uid)`; `spawnScheduledPlayer` (`spawnPlayerFromSchedule`) derives `max_health` from Stamina; `stepPlayerMovements` (`updatePlayerPositions`) passes the Speed multiplier and the Stamina-scaled sprint pool (`getPlayerMaxStamina` in `GameState/simulation/player-stamina.ts`) into physics |
| Combat lookup | `GameState/simulation/combat-simulation-opts.ts` | `getPlayerStatsForCombat(state, uid)` falls back to the default block so a uid mid-leave never scales by a missing record |
| Combat sites | `GameState/simulation/apply-melee-attack.ts`, `apply-damage.ts`, `apply-cast-spell.ts` | Attack, Defense, and the spell's `governing_stat` (damage *and* healing) are applied here; `apply-healing.ts` applies no stat of the target's |
| Combat tests | `GameState/Combat.test.ts` (`describe("Player stats")`) | One test per stat effect |
| Equipment bonuses | `Equipment/equipment-stat-bonuses.ts`, `GameState/simulation/combat-simulation-opts.ts` | Worn armour's `stat_bonuses` are added to the stat block the combat formulas run on (`getPlayerStatsForCombat` → `applyEquipmentStatBonuses`); the stored block (what is earned and saved) is untouched, and the character sheet shows the bonus beside it. `GameState/ArmourInCombat.test.ts` pins a full iron set softening a hit. Movement and stamina still read the stored block. |
| Physics | `physics/updatePlayerPosition.ts`, `physics/PhysicsEngine.ts`, `physics/IPhysicsEngine.ts` | Optional trailing `movementSpeedMultiplier` argument, then an `IPlayerMovementFrictionOpts` (the world's `ground_friction` / `air_friction` and the player's friction `multiplier`, see `physics/MovementFriction.ts`); per-player multipliers behind `setPlayerMovementSpeedMultiplier` / `setPlayerFrictionMultiplier`, world friction behind `setMovementFriction` |
| Physics tests | `physics/updatePlayerPositionSpeedStat.test.ts`, `physics/updatePlayerPositionFriction.test.ts` | Top speed scales with the multiplier (times `WALK_SPEED`, sprint and crouch multipliers); friction only changes how quickly it is reached |
| Spell hook | `Combat/Spell.ts` | Every `SpellDefinition` names a `governing_stat: PlayerStatId`, scaling its projectile `impact.amount` or its `self_heal` amount |
| Wire event | `player/PlayerStateUpdatedEvent.ts` | `playerStateUpdated` carries `health`, `max_health`, `mana`, `max_mana`, `stats`, `friction_multiplier` — sent when any of it changes, to the players in range |
| Server broadcast | `packages/lorahworld-game-server/src/game-loop/post-tick-broadcast/player-state-event.ts` | Reads `state.player_stats[uid]` into the event |
| Client store | `apps/lorahworld-client/src/game/stores/usePlayerStatesStore.ts` | Mirrors the latest event per uid |
| Client speed sync | `apps/lorahworld-client/src/game/hooks/useSyncLocalPlayerSpeedStat.ts` | Pushes the local player's Speed into the prediction engine (also re-applied after `addPlayer` in `useHandlePlayerMovedEvent.ts`) |
| Client friction sync | `apps/lorahworld-client/src/game/hooks/useSyncLocalPlayerFrictionMultiplier.ts` | Same pattern for `friction_multiplier` (the world's own friction arrives on `timeSync` via `providers/TimeSyncProvider.tsx`) |
| Character sheet | `apps/lorahworld-client/src/game/hud/inventory/InventoryStatsPanel.tsx` | One row per registry entry |
| Wiki | `apps/lorahworld-client/src/app/docs/stats/page.tsx`, `components/docs/player-stat-wiki-stats.ts` | `/docs/stats`, entries anchored `#stat-<id>`; spells link their governing stat |

## The one rule: stats are ratios against the base

Every formula is `value / PLAYER_STAT_BASE_VALUE`. At the base value (10) a
stat is a no-op, so the shared tuning constants (`MELEE_ATTACK_DAMAGE`, a
spell's registry `damage`, a mob's `attack_damage`, the movement force,
`config.max_health`) describe a fresh character exactly. 20 doubles what a
stat governs, 5 halves it. Defense runs the other way: incoming damage is
*divided* by the ratio. Values are clamped to 1..100 so a ratio never hits
zero or infinity. Keep new formulas on this rule so the wiki's "Effect" text
in `describePlayerStatEffect` stays true.

Current effects:

- `attack` scales melee damage (`scaleMeleeDamage`).
- `defense` divides every hit a *player* takes, from mobs, swings and projectiles alike (`mitigateDamageByDefense` in `damagePlayer`; the logged `entityDamaged.amount` is the mitigated number).
- `speed` multiplies the movement force (`getMovementSpeedMultiplier`), server-side and in client prediction.
- `stamina` scales `max_health` at spawn (`scaleMaxHealth`) and the sprint stamina pool (`scaleMaxStamina` on `SPRINT_STAMINA_BASE_MAX`), read every physics step, so double the base stat sprints twice as long; the drain and refill *time* are fixed (see `physics/SprintStamina.ts` and the `character-and-camera` skill). The pool reaches the client as `max_stamina` on `playerMoved`, which the prediction engine adopts on every reconcile.
- `fire_magic` / `water_magic` / `wind_magic` / `earth_magic` scale the damage of spells whose `governing_stat` they are (`scaleSpellDamage` in `resolveSpellCast`, stamped onto the projectile's `impact`): fireball, waterball, wind gust and rock blast respectively.
- `life_magic` scales the healing of the life spells the same way (`scaleSpellHealing`): the healing orb's heal impact and the mend's self-heal. A target's own stats never change how much healing lands (Defense only mitigates damage).

**Skills on top of stats.** The stamina tree's passives (see `skill-trees`)
fold in *after* the stat's scaling, through `PlayerStats/body-modifiers.ts`
(`resolveBodyModifiers`, summed over every tree): maximum health
(`GameState/simulation/player-vitals.ts` `getPlayerMaxHealth`, used at spawn
and refreshed when a rank changes), the sprint pool (`getPlayerMaxStamina`),
the damage a player takes (after Defense, in `damagePlayer`) and the healing
food starts. A magic school's tree tunes that school's spells after the
governing stat's scaling (`Combat/spell-modifiers.ts`). The stat block itself
is unchanged by skills, so the character sheet shows base stats.

Nothing raises a stat yet and stats are not persisted with the character:
`player_stats` is seeded with defaults on join and dropped on leave. To test
an effect, mutate `state.player_stats[uid].<stat>` directly on the exported
state in a test, as `Combat.test.ts` does.

## Adding a new stat

1. **Register the id.** Append it to `playerStatIds` in
   `PlayerStats/PlayerStatId.ts`. The `PlayerStatId` union, `PlayerStats`
   type, schema and defaults update from this list.
2. **Add the registry entry** to `PLAYER_STATS` in
   `player-stat-registry.ts`: `stat_id`, `display_name`, `description` (one
   sentence saying what it scales — this is the character sheet tooltip and
   the wiki description), `category`, `base_value` (use
   `PLAYER_STAT_BASE_VALUE` unless there is a reason not to). TypeScript
   will refuse to compile until every id has an entry.
3. **Decide whether it has an effect yet.** A stat with no formula is
   allowed (it exists, syncs, shows on the sheet and wiki), but say so in
   its description. For an effect, add a pure function to
   `stat-modifiers.ts` built on `getPlayerStatRatio`, export it from
   `PlayerStats/index.ts`, and call it at the simulation site:
   - combat: read the stat with `getPlayerStatsForCombat(state, uid)` inside the relevant `GameState/simulation/*` function;
   - spawn-time values (max health, max mana): `spawnPlayerFromSchedule` in the builder (max health through `getPlayerMaxHealth` in `simulation/player-vitals.ts`, which also applies the health skills);
   - per-tick regen or movement: the builder's `regenerateMana` / `regenerateHealth` (food-driven, see `inventory-and-items`) / `updatePlayerPositions`;
   - anything the client predicts (movement, jump) must also reach the prediction engine — mirror the `useSyncLocalPlayerSpeedStat` pattern and remember `PhysicsEngine.addPlayer` starts every player neutral, so re-apply after it.
   If the effect belongs to spells, prefer a `governing_stat` on the spell over a new formula (see below).
4. **Wiki wording.** `describePlayerStatEffect` in
   `apps/lorahworld-client/src/components/docs/player-stat-wiki-stats.ts`
   phrases the default ratio effect; add a `case` only if the new stat
   behaves differently (Defense is the existing example).
5. **Tests.**
   - `PlayerStats/PlayerStats.test.ts`: add the formula to the "no-op at base" and "doubling" tests.
   - `GameState/Combat.test.ts` `describe("Player stats")`: one test that sets the stat on `state.player_stats[uid]` and asserts the scaled outcome. Give mobs enough health to survive a doubled swing (`slimeAt(pos, { health: ... })`).
   - Any test that hand-builds a stat block must include the new key — the schema is `.strict()` and every stat is required. Build blocks with `{ ...createDefaultPlayerStats(), <stat>: value }`.
6. **Document it** in this skill's effect list (CLAUDE.md only points here; do not grow it).

Nothing else needs touching: the game state schema, the `playerStateUpdated`
event, the server broadcast, the client store, `InventoryStatsPanel` and
`/docs/stats` all iterate the registry.

## Giving a spell a governing stat / adding a magic school

- A spell names its stat in `Combat/Spell.ts` (`governing_stat`). `resolveSpellCast` scales the projectile `impact.amount` (`scaleSpellDamage` for a damage impact, `scaleSpellHealing` for a heal impact) by that stat and stamps the result on the projectile, so flight simulation never knows who cast it; a `self_heal` amount is scaled by `scaleSpellHealing` and applied at once.
- The stat also stretches the status effects a spell lays: `apply-cast-spell.ts` multiplies the caster's `duration_multiplier` by the governing stat's ratio (the `enchantment` stat's whole job — its school's spells wound nothing). See the `magic` skill.
- A new magic school (say `ice_magic`) is a new stat per the steps above with `category: "magic"` and no new formula: `scaleSpellDamage` / `scaleSpellHealing` take the stat id. Then point the new spell's `governing_stat` at it. The wiki's `listSpellsGovernedByStat` derives the "Governs" row and the spell page's badge from the spell registry, and `Spell.test.ts` already checks every spell's `governing_stat` is a registered id. The magic stats are `fire_magic`, `water_magic`, `wind_magic`, `earth_magic`, `life_magic`, `arcane_magic`, `frost_magic` and `enchantment`, each governing every spell of its school (and its id is also its tree's — `Spell.test.ts` insists a spell's `skill_tree_id` equals its `governing_stat`). The four elemental schools each govern their staff's own spell (cast by its staff or its wand) and the spells their tree teaches; `life_magic` governs both life spells, cast by the one healing staff (left click the orb, right click the mend). Follow one of those pairings when adding a school.

## Verifying

The apps consume the common package's **built** `dist`, so rebuild it before
typechecking or testing the server or client:

```bash
cd packages/lorahworld-common && bun run build
bun run test --filter packages/lorahworld-common
bun run typecheck          # whole monorepo (turbo builds common first)
bun run test               # all workspaces
```

Fast loop while iterating on formulas:

```bash
bun test packages/lorahworld-common/src/PlayerStats
bun test packages/lorahworld-common/src/GameState/Combat.test.ts -t "Player stats"
```

## Gotchas

- `PLAYER_STAT_MIN_VALUE` is 1, not 0: a zero stat would mean no damage dealt, infinite damage taken, or a frozen player. `clampPlayerStatValue` and `getPlayerStatRatio` both guard this; keep any future stat-setting path (an admin command, gear bonuses, levelling) going through the clamp.
- `max_health` and `max_mana` are per player on the wire. Read them from the `playerStateUpdated` event / `usePlayerStatesStore`, not from the public config, anywhere a bar or label needs a maximum.
- `entityDamaged.amount` for a player target is post-Defense. Tests asserting damage on players must account for the victim's Defense.
- The HUD and remote health bars only ever see the broadcast, so a stat that changes a maximum has to change the value the builder writes into `player_states`, not just the formula.
