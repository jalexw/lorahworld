---
name: combat-and-mobs
description: Lorahworld's combat system — melee swings, the data-driven spell registry and projectiles, mana and cooldowns, the mob type registry with wander/aggro/chase AI, melee and ranged (projectile-hurling) mobs, and spawning (and the per-world peaceful setting), damage and the combat log, player hitboxes derived from character height, and the client's combat controls, effects and mob/projectile rendering. Bows, arrows and skill trees have their own skill, `archery-and-skill-trees`. Use when the user mentions combat, melee, attacking, a spell, fireball/waterball/wind gust/rock blast, projectiles, mana, mobs, slimes, imps or goblins, mob AI, spawning, damage, health bars, hit detection, ranged mobs, the evil wizard, or adding a spell, mob or projectile type.
---

# Combat, mana & mobs

Shared code: `packages/lorahworld-common/src/Combat/` (`@lorahworld/common/Combat`)
and `GameState/simulation/`.

| File | Role |
| --- | --- |
| `Combat/combat-constants.ts` | Tuning: melee damage/range/arc/cooldown, the cast's forward offset, `MANA_REGEN_PER_SECOND`, mob spawn caps/interval/radii, `MOB_DESPAWN_DISTANCE` + `MOB_DESPAWN_AFTER_SECONDS`, wander timings, `secondsToTicks`. The cast height and the player hitbox are *derived* from the rig (below), not constants. |
| `Combat/Spell.ts` | `SpellId` + `SPELLS`: per spell the mana cost, cooldown, `icon_path` (under the client's `public/spells/`), `governing_stat` (the caster's magic stat that scales its damage or healing) and an `effect` — a `SpellEffect` union: `{ kind: "projectile", projectile_type_id, impact, speed, lifetime_seconds, hit_radius }` (the `impact` is `{ kind: "damage" \| "heal", amount }`) or `{ kind: "self_heal", heal_amount }`. `getSpellProjectile(spell)` narrows to the projectile config or `null`. The elemental four (`fireball`, `waterball`, `wind_gust`, `rock_blast`, one per school) are damaging projectiles tuned as a spread: the wind gust is the cheapest, fastest and weakest, the rock blast the dearest, slowest and hardest hitting, fire and water in between. Life magic has two spells sharing one school: `healing_orb` (a *healing* projectile that mends the first entity it touches, mob or player, never its caster) and `mend` (a self-heal, refused at full health so the mana is kept). |
| `Combat/MobType.ts` | `MOB_TYPES` (`slime`, `imp`, `goblin`, `evil_wizard`): stats only. The goblin and the evil wizard wear the player rig (`appearance` on the definition), so their `hit_radius` / `hitbox_center_height` are derived from `Combat/goblin-appearance.ts` (`GOBLIN_APPEARANCE`: green skin, cat eyes, bald, height at the rig's minimum) and `Combat/evil-wizard-appearance.ts` (`EVIL_WIZARD_APPEARANCE`: sallow, red-eyed, white-maned, purple-robed, height at the rig's maximum) through the same `character-metrics.ts` helpers a player's hitbox uses. A mob with a `ranged_attack` (`IMobRangedAttack`: `spell_id`, `cast_height`, `keep_distance`) hurls that spell's projectile instead of swinging, carrying its `attack_damage`; `held_item_type_id` names the item the client draws in a rig-wearing mob's hand (the wizard's `fire_staff`); `equipment` is the loadout a rig-wearing mob wears through the player equipment system (`@/Equipment`, see `inventory-and-items`) — the wizard's purple cloth set and a `wizard_hat` dyed to match, the goblin's `leather_tunic` over bare feet — and `getMobEquipmentLoadout(def)` falls back to the starter outfit in the appearance's default colours for a mob without one. `spawn_weight: 0` keeps a mob out of the ambient roll — the evil wizard only appears as a wizard totem's garrison (see `world-structures`). `loot` is the drop table rolled when one dies (`Inventory/item-drops.ts`; goblins carry arrows and the odd bow — see `archery-and-skill-trees`). |
| `Combat/CombatEntityRef.ts` | `TCombatEntityRef` (`{ kind: "player", uid }` \| `{ kind: "mob", mob_id }`), its zod schema (shared by the damage/heal events and the projectile owner) and `isSameCombatEntity`. |
| `Combat/ServerMobState.ts`, `ServerProjectileState.ts` | Zod schemas for the `mobs` and `projectiles` records in the game state (a mob's optional `far_from_players_since_tick` is its despawn clock; a structure guard's `home_position` and `structure_site_key`, see `world-structures`); `projectileTypeIds` lists one projectile type per projectile spell plus the `arrow` (loosed by bows; an arrow also carries a `gravity`, the `skill_tree_id` its hits train and the `drop_item_type_id` it leaves where it lands — see `archery-and-skill-trees`), `projectileImpactSchema` is the damage-or-heal payload a projectile carries, and `owner` is the entity ref (player or mob) that launched it — the one entity it can never strike, and the source credited when it lands. |
| `Combat/combat-math.ts` | Melee arc, projectile sweep and aim math. |
| `Combat/projectile-flight.ts` | Exact flight under a projectile's `gravity` (0 for spells): `getProjectilePositionAt` / `getProjectileVelocityAt` / `stepProjectileFlight`, shared by the server's per-tick steps and the client's extrapolation so an arrow's arc agrees on both. |
| `Combat/character-metrics.ts` | Re-exports `getSpellCastHeight` / `getPlayerHitboxRadius` / `getPlayerHitboxCenterHeight` from `player/character-metrics.ts`: derived from the rig the appearance is drawn on (its rig style and body type) × its height — the chest for casts, a sphere from the ankles to the neck for the hitbox. Called with `state.player_appearances[uid]`; see the `character-and-camera` skill. |
| `Combat/CombatLogEntry.ts` | The combat log the builder drains per tick. |
| `GameState/simulation/apply-melee-attack.ts` | Arc in front of the attacker; hits mobs and players; Attack stat scaling. |
| `GameState/simulation/apply-cast-spell.ts` | Mana + cooldown gated, then switches on the spell's `effect` (launched from `player-projectile-origin.ts`, the chest-height origin and aim clamps a bow shares): a projectile spell spawns a straight-line projectile stamped with its stat-scaled `impact` (damage or healing) and hit radius, so flight simulation never knows who cast it; a self-heal calls `healPlayer` on the caster (ignored, mana kept, at full health). |
| `GameState/simulation/apply-healing.ts` | `healPlayer` / `healMob`: the counterparts of the damage helpers — restore up to the amount, capped at the target's maximum (a mob's from its type), log `entityHealed` only when something was actually restored, and return it. Defense plays no part. |
| `GameState/simulation/simulate-mobs.ts` | Wander → aggro → chase → attack: melee mobs close to `attack_range` and swing; ranged mobs close to `attack_range`, fire (`mob-ranged-attack.ts`: `launchMobProjectile` spawns the spell's projectile from the mob's `cast_height` straight at the target's hitbox centre, owned by the mob) and back away from anyone inside `keep_distance`. A wandering guard past `STRUCTURE_GUARD_LEASH_RADIUS` from its `home_position` heads home. `mob-movement.ts` holds the ground-locked step and the yaw/distance helpers. |
| `GameState/simulation/simulate-projectiles.ts` | Steps each projectile along its flight (`stepProjectileFlight`) and sweeps against entities/terrain/solid blocks; the first entity struck gets the projectile's `impact` (`applyProjectileImpact`: damage or heal, mob or player). A projectile with a `skill_tree_id` grants its owner skill experience for the damage it deals a mob; one with a `drop_item_type_id` that hits the ground leaves that item there. |
| `GameState/simulation/spawn-mobs.ts` | Spawns near living players on an interval unless the world's `mob_spawning` is `peaceful` (from its `worlds` row; `DEFAULT_MOB_SPAWNING` for the default world). Structure garrisons are posted separately by `spawn-structure-garrisons.ts` (see `world-structures`). |
| `GameState/simulation/apply-set-mob-spawning.ts` | `applyMobSpawningSetting`: the admin `/mobs` command (`setMobSpawning`, see `worlds-and-admin`) applied in the tick — writes `state.mob_spawning`, resets the spawn timer, and for `peaceful` removes every mob, logging each as `mobDespawned` (`despawned`) so clients drop them without a death effect. |
| `GameState/simulation/despawn-distant-mobs.ts` | Runs before spawning each tick in worlds whose `mob_despawning` is `distant` (the default; `never` worlds keep mobs until killed for dungeon-style clears): a mob farther than `MOB_DESPAWN_DISTANCE` (horizontally) from every player in the world — dead ones waiting to respawn included — starts a timer; back in range clears it; `MOB_DESPAWN_AFTER_SECONDS` of it logs `mobDespawned` with reason `despawned` (no death effect on the client) and frees the slot under the cap. An empty world drains its mobs the same way. The setting is plumbed exactly like `mob_spawning` (`DEFAULT_MOB_DESPAWNING` for the default world; see `worlds-and-admin`). |
| `GameState/simulation/apply-damage.ts` | Shared damage helpers (`damageMob` returns what it dealt and whether it killed, and fires `onMobKilled` — wired by the builder to `dropMobLoot` in `apply-mob-loot.ts`); player damage is mitigated by Defense; deaths reuse the respawn flow and fire `IApplyDamageOpts.onPlayerKilled` (as does `/suicide`), which the builder wires to spilling the victim's inventory per the world's `inventory_on_death` rule — see the `inventory-and-items` skill, "Death". |
| `GameState/simulation/apply-suicide.ts` | The chat's `/suicide` (`suicide` event, discrete like combat): kills a living player outright, unmitigated by Defense; ignored for dead or unspawned players. |
| `GameState/simulation/combat-simulation-opts.ts` | `ICombatSimulationOpts`: state, config, living-player snapshot, `log` callback — every simulation function is a plain function of these so it can be tested alone; `game-state-builder.ts` keeps one-line methods handing it that context. |
| `GameState/ground-sampler.ts` | Cached-per-terrain ground sampling shared by mobs, projectiles and players. |

Player state carries `mana` / `max_mana` (config `max_mana`, scaled per player
by stats) plus melee/cast cooldown ticks. Tests: `GameState/Combat.test.ts`,
`Combat/Spell.test.ts`, `apps/lorahworld-server/src/game-loop/GameTickCombat.test.ts`.

## Wire flow

Combat actions are discrete socket events (movement is coalesced per tick,
so an "attack" flag would drop swings): `meleeAttack` (camera yaw) and
`castSpell` (`spell_id` + yaw + pitch) are validated, uid-stamped and
queued (see `socket-events`). Everything combat does goes into the combat
log, which `post-tick-broadcast.ts` turns into `projectileSpawned` /
`projectileRemoved` / `entityDamaged` / `entityHealed` / `mobStateUpdated` / `mobDespawned`
and the per-tick `playerStateUpdated` (health + mana with per-player maxima,
the stat block, and `health_regen_remaining` while eaten food is still
mending the player — see `inventory-and-items`). **Spells are data, not events**: adding a spell never
adds a socket event.

## Client (`apps/lorahworld-client/src/`)

| File | Role |
| --- | --- |
| `game/controls/useCombatControls.ts` | Left click while pointer-locked uses the equipped item by its `use_action`: `melee` → `meleeAttack`, `spell` → `castSpell`, `bow` → hold to draw and release to loose (`game/archery/bow-draw-controller.ts`, see `archery-and-skill-trees`; right click lowers a drawn bow), `place_block` / empty hand → block edits. Right click casts a spell focus's `secondary_spell_id` if it has one (the healing staff's mend; skipped locally at full health, as the server would refuse it). Both clicks share one local cast cooldown, mirroring the server's single `cast_ready_tick`. Plays the sound and triggers the one-shot animation locally at click time. |
| `game/hooks/useHandleCombatEvents.ts` | Feeds `game/stores/useMobsStore.ts`, `useProjectilesStore.ts`, `useCombatEffectsStore.ts`, `usePlayerStatesStore.ts`; flashes the damage vignette and plays `take_damage` when the local player is hit; on `entityHealed` spawns a `heal_glow` on whoever was mended and plays `healed` when that is the local player. |
| `game/world/mobs/mob-models.ts` | Client mob model registry per mob type (`SlimeModel.tsx`, `ImpModel.tsx`, `GoblinModel.tsx`, `EvilWizardModel.tsx`), read by `MobRenderer.tsx` and the wiki's mob previews. Mobs dead-reckon like remote players and carry `MobHealthBar.tsx` (the shared `BillboardHealthBar`). `MobModelProps` gives a model the `bodyMaterialRef` to flash on damage and, in the game scene, a `movementRef` (the mob's latest snapshot) for models that animate with movement. |
| `game/world/mobs/GoblinModel.tsx` | A mob wearing the **player character rig**: renders `CharacterModel` with `GOBLIN_APPEARANCE` and the mob type's `equipment` loadout (`getMobEquipmentLoadout`), hangs `GoblinHorns.tsx` in the rig's `headAccessory` slot (horns laid out in head space by the pure `goblin-rig.ts`, which also derives `GOBLIN_HEALTH_BAR_HEIGHT` to clear the horn tips off `createPlayerModelShape(GOBLIN_APPEARANCE)`) and points the `headMaterialRef` at the mob's `bodyMaterialRef` so the head flashes. When given a `movementRef` it mounts `MobRigAnimator.tsx` — `useCharacterAnimations` + `useCharacterAnimationsController`, with the mob's `appearance` so the clips built for its rig style play — so the goblin idles, walks and runs with the character's own clips; the wiki preview (no clips store, no ref) shows it at rest. See `character-and-camera` for the rig's accessory slot. |
| `game/world/mobs/EvilWizardModel.tsx` | The evil wizard on the player rig: `CharacterModel` with `EVIL_WIZARD_APPEARANCE` and the type's `equipment` — its robes and pointed hat are worn items, the hat drawn by `game/equipment/wearables/WizardHatModel.tsx` exactly as it would be on a player — and the mob type's `held_item_type_id` as `heldItemTypeId` so the staff rides the hand; `wizard-rig.ts` derives `EVIL_WIZARD_HEALTH_BAR_HEIGHT` from the loadout through `getDressedRigHealthBarHeight`. `MobRigAnimator` takes a `heldItemCarryWeightRef` so the carry pose blends with the clips like a player's. |
| `game/world/projectiles/projectile-models.ts` | `PROJECTILE_MODELS`: in-flight model (`FireballProjectile.tsx`, `WaterballProjectile.tsx`, `WindGustProjectile.tsx`, `RockBlastProjectile.tsx`, `HealingOrbProjectile.tsx`) + impact burst per projectile type, read by `ProjectileRenderer.tsx` and `useHandleCombatEvents`. Projectiles extrapolate their flight (straight for spells, the exact arc for a projectile with `gravity`) from the single spawn event (read through `useProjectile`, which the shader warm-up feeds a stand-in); their glow is a `PooledPointLight`, like the staffs' and the blasts' (never a raw `<pointLight>` — see `client-performance`, "Shader compiles"); the wind gust orients its whirl along its velocity, the rock blast tumbles and casts no light, the healing orb breathes with a halo of motes. |
| `game/world/effects/CombatEffectsRenderer.tsx` | Impact bursts and hit flashes: `EFFECT_STYLES` has one entry per `CombatEffectKind` (`game/stores/useCombatEffectsStore.ts`) — an `<x>_impact` per projectile type, `heal_glow` (the bloom on a mended entity) and `mob_death`. |
| `game/hud/` | `mana-bar.ts`, `health-bar.ts`, `Crosshair.tsx` (pointer-locked), `DamageVignette.tsx`, `DeathOverlay.tsx` + `respawn-countdown.ts` (the death screen, below). |
| `game/hooks/usePlayerAlive.ts` | `usePlayerIsDead(uid)` / `usePlayerAlive(uid)`: boolean selectors over `usePlayerStatesStore` (re-render only on the death/respawn transitions). |
| `game/hooks/useCharacterOpacityFade.ts` (+ `character-fade.ts`) | Fades a character model in on mount (spawn) and follows a `visible` flag afterwards: a dead body dissolves over `CHARACTER_DEATH_FADE_OUT_SECONDS`, a respawn materializes over `CHARACTER_SPAWN_FADE_IN_SECONDS`. Used by `PlayerRenderer.tsx` and `MultiPlayerRenderer.tsx` with `!usePlayerIsDead(uid)`. |

Per-tick snapshots reach the frame loop through ref subscriptions, never
React re-renders.

### Player death

There is no dedicated "player died" event. A killing blow leaves the player
in `state.player_states` at health 0 (and records `player_last_death`, and
fires `onPlayerKilled` so the builder spills the victim's pockets per the
world's `inventory_on_death` rule — the `inventory-and-items` skill,
"Death") — so
does the chat's `/suicide` (`suicide` event → `simulation/apply-suicide.ts`,
which drops a living player to 0 outright, skipping Defense, and logs an
`entityDamaged` with the player as both source and target for the health
they had, so the same death feedback plays); the
next tick's `scheduleDeadPlayerSpawns` books a respawn `respawn_time` ticks
out, and until it lands the server keeps broadcasting the dead player's
`playerStateUpdated` (health 0) and `playerMoved` (the spot they fell) every
tick, plus `playerSpawnScheduled` with the spawn tick. The respawn arrives
as `playerSpawned` + a full-health state update in the same tick.

The client derives everything from that: `usePlayerIsDead` is "state known
and health ≤ 0". `DeathOverlay.tsx` (gated on the local player having
spawned in the current world, so a stale entry from before a world swap
never shows it) fades a dark red wash in over the HUD with a "You died"
message and `RespawnTimer`, which reads the spawn tick from
`usePlayerSpawnDetailsStore`, "now" from the latest state broadcast's
`server_tick` (polled on an interval, not subscribed) and the tickrate from
`useGameServerConfigStore` through `getRespawnCountdown` — "Respawn
pending…" for the tick before the schedule lands, then whole seconds
rounded up. Both character renderers dissolve the body through
`useCharacterOpacityFade`, `useGameLoop` stops sending movement inputs
(so prediction can't walk the corpse away and rubber-band), and
`useCombatControls` already ignores clicks from a dead player.

## Recipes

**Add a spell:** add the `SpellId` and a `SPELLS` entry in `Combat/Spell.ts`
(mana cost, cooldown, icon under `public/spells/`, `governing_stat`, and its
`effect`: a projectile config with a damage or heal `impact`, or a
`self_heal`); add an item that casts it (`use_action: { kind: "spell", spell_id }`,
or as a focus's right-click `secondary_spell_id`, see `inventory-and-items`);
if it needs a new projectile type, add the id to
`projectileTypeIds` in `ServerProjectileState.ts`, a `CombatEffectKind` for
its impact with an `EFFECT_STYLES` entry, and a `PROJECTILE_MODELS` entry
with a model component. A new *kind* of effect (a buff, an area effect) is a
new member of the `SpellEffect` union plus a `case` in `resolveSpellCast`
and in the wiki's `describeSpellPower` / `describeSpellEffect`. Spell icons
are 16×16 pixel-art PNGs under `public/spells/` (the elemental four and the
healing orb share one comet silhouette recolored per element; the mend is a
heart). The wiki's `/docs/spells` and the stat page derive everything else.

**Add a mob:** add a `MOB_TYPES` entry (stats; a `ranged_attack` naming a
projectile spell makes it hurl that projectile instead of swinging, and
`spawn_weight: 0` reserves it for structure garrisons), a model component
registered in `mob-models.ts`, and any AI difference in `simulate-mobs.ts`; a `loot` table makes it drop items when killed. `/docs/mobs`
renders a live turntable from the registry, and `wiki-stats.test.ts` pins the
spawn shares, so adjust it when weights change. A humanoid mob can reuse the
player rig the way the goblin does: define its appearance in common (so the
hitbox derives from its rig and height), give the type an `equipment`
loadout (clothes and hats are worn items — add a wearable item type rather
than mob-specific geometry), render `CharacterModel` with both, put any
geometry that is not an item (horns) in `headAccessory`, and mount
`MobRigAnimator` (with the appearance) when a `movementRef` is supplied.

**Add a stat-scaled effect:** see the `player-stats` skill.

**Add a movement effect (frictionless dash, ice skating, slow):** set the
player's `friction_multiplier` in `state.player_states[uid]` (0 =
frictionless, 1 = the world's friction; see the `worlds-and-admin` skill) and
restore it when the effect ends; it already reaches the client's prediction
engine through `playerStateUpdated`.

Rebuild the common package before testing the apps.
