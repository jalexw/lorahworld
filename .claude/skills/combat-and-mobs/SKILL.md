---
name: combat-and-mobs
description: Lorahworld's combat system — melee swings and the melee strike registry (swing, sword slash, thrust, crushing blow, whirlwind), the data-driven spell registry (one file per school) and projectiles (fans, arcs, scaled models), mana and cooldowns, the mob type registry with wander/aggro/chase AI, melee and ranged (projectile-hurling) mobs, passive animals (deer, rabbits) that graze and flee when hurt, the bear (hostile, but out by day with the animals, capped per world), cosmetic mob variants (a rabbit's or a bear's coat, rolled at spawn), and spawning by the light — monsters in the dark, animals by day, in a ring clear of every player — (and the per-world mob spawning setting: standard, peaceful — animals only — or no-mobs), damage and the combat log, player hitboxes derived from character height, and the client's combat controls, effects and mob/projectile rendering. Bows and arrows have their own skill, `archery`, and skill trees theirs, `skill-trees`. Use when the user mentions combat, melee, attacking, a spell, fireball/waterball/wind gust/rock blast, projectiles, mana, mobs, slimes, imps or goblins, animals, deer or rabbits, bears, mob variants (coats, colours), friendly or passive mobs, peaceful or no-mobs worlds, mob AI, spawning, spawn distance, night-time or daylight spawning, damage, health bars, hit detection, ranged mobs, the evil wizard, or adding a spell, mob or projectile type.
---

# Combat, mana & mobs

Shared code: `packages/lorahworld-common/src/Combat/` (`@lorahworld/common/Combat`)
and `GameState/simulation/`.

| File | Role |
| --- | --- |
| `Combat/combat-constants.ts` | Tuning: melee damage/range/arc/cooldown, the cast's forward offset, `MANA_REGEN_PER_SECOND`, the population caps per temperament (`MAX_HOSTILE_MOBS_PER_WORLD` 10, `MAX_PASSIVE_MOBS_PER_WORLD` 6), the spawn interval, the spawn ring (`MOB_SPAWN_MIN_RADIUS` 24 — beyond every ambient mob's aggro radius — to `MOB_SPAWN_MAX_RADIUS` 40) and `MOB_SPAWN_PLACEMENT_ATTEMPTS`, `MOB_DESPAWN_DISTANCE` + `MOB_DESPAWN_AFTER_SECONDS` and the dawn's `MOB_DAYLIGHT_DESPAWN_DISTANCE`, `MOB_FLEE_SECONDS`, wander timings, `secondsToTicks`. The cast height and the player hitbox are *derived* from the rig (below), not constants. |
| `Combat/Spell.ts`, `Combat/spells/` | The spell registry: `spells/SpellId.ts` (the id list), `spells/SpellDefinition.ts` (the types) and one file per school (`fire-spells.ts`, `water-spells.ts`, `wind-spells.ts`, `earth-spells.ts`, `life-spells.ts`), assembled into `SPELLS` by `Spell.ts`. Per spell the mana cost, cooldown, `icon_path` (under the client's `public/spells/`), `governing_stat` (the caster's magic stat that scales its damage or healing), `skill_tree_id` (its school's tree: casting trains it and its passives tune the spell — see `skill-trees`) and an `effect` — a `SpellEffect` union: `{ kind: "projectile", projectile_type_id, impact, speed, lifetime_seconds, hit_radius, count?, spread_radians?, gravity?, scale? }` (the `impact` is `{ kind: "damage" \| "heal", amount }`; `count` projectiles fanned across `spread_radians`, `gravity` arcs it like an arrow, `scale` sizes the client model), `{ kind: "self_heal", heal_amount }`, `{ kind: "self_regen", heal_amount, duration_seconds }` (the food regeneration effect, stacking with it) or `{ kind: "flower_field", radius, max_flowers, clumps, flowers }` (flowers spring up from the grass round the caster). `getSpellProjectile(spell)` narrows to the projectile config or `null`; `getSpellProjectileCount`. Each staff's own spell: `fireball`, `waterball`, `wind_gust`, `rock_blast` (tuned as a spread: the gust cheapest, fastest and weakest, the rock blast dearest, slowest and hardest), and the healing staff's `healing_orb` (a *healing* projectile that mends the first entity it touches, mob or player, never its caster) and right-click `mend` (a self-heal, refused at full health so the mana is kept). Taught by the school trees and bound to the staff: `ember_volley` / `meteor`, `water_jet` / `bubble_barrage`, `zephyr_dart` / `gale`, `pebble_spray` / `boulder_toss` (arcs), `renewal` (self-regen) / `healing_wave` / `flower_field`; the projectile ones reuse their school's projectile type at another `scale`. |
| `Combat/spell-modifiers.ts` | `resolveSpellModifiers(skills, spell)`: the caster's passives in the spell's own school as damage / healing / mana cost / cooldown multipliers; `getSpellManaCost`, `getSpellCooldownSeconds` (the client's gates use these too). |
| `Combat/MeleeStrike.ts`, `Combat/melee-modifiers.ts` | `MELEE_STRIKES`: every way a weapon is swung — damage, range, arc, cooldown, `icon_path` (under `public/strikes/`) and the `skill_tree_id` it trains. `swing` (the `MELEE_ATTACK_*` constants, no tree: sticks, axes, a bare `meleeAttack`), the sword's `sword_slash`, and the swordsmanship techniques `thrust` (long and narrow), `crushing_blow` (heavy, slow) and `whirlwind` (all around). A melee item names its strike (`use_action.strike_id`, default `swing`). `resolveMeleeStrike(strike_id, skills)` applies the strike tree's passives (damage, cooldown, reach). |
| `Combat/MobType.ts`, `MobTypeDefinition.ts`, `animal-mob-types.ts`, `bear-mob-type.ts` | `MOB_TYPES` (`slime`, `imp`, `goblin`, `evil_wizard`, the animals `deer` and `rabbit` from `animal-mob-types.ts`, and the `bear` from `bear-mob-type.ts` — an animal but hostile, out by day with the grazers, rare (`spawn_weight` 1 against the deer's 2 and the rabbits' 3) and capped at `BEAR_MAX_PER_WORLD` by its `max_per_world`; it charges faster than a player walks and drops the most meat): stats only; the entry's shape, the id list, `mobTemperaments` and `mobSpawnLights` live in `MobTypeDefinition.ts` (re-exported by `MobType.ts`). Every type has a `temperament` — `hostile` (aggro, chase, attack) or `passive` (an animal: no attack, `aggro_radius` 0, runs from whatever hurts it at its `move_speed`) —, a `spawns_in` light (`darkness` for the monsters, `daylight` for the animals) and a `wander_idle_chance` (the animals stop to graze). The animals drop `meat` (`DEER_MEAT_DROP_RANGE`, `RABBIT_MEAT_DROP_CHANCE`, `BEAR_MEAT_DROP_RANGE`). The deer is drawn `DEER_BODY_SCALE` (1.6) times its model's own size; its `hit_radius` / `hitbox_center_height` are the model's measurements times the same constant, which the client's `DeerModel` scales by. An optional `max_per_world` caps a type on top of its temperament's cap. `variants` (`IMobVariantDefinition`: `variant_id`, `display_name`, `spawn_weight`; the first is the default) are a type's cosmetic looks — `RABBIT_VARIANTS` (brown, grey, black, white) and `BEAR_VARIANTS` (brown, black, cinnamon, white), each exported with its id union (`RabbitVariantId`, `BearVariantId`) for the client's palettes. The goblin and the evil wizard wear the player rig (`appearance` on the definition), so their `hit_radius` / `hitbox_center_height` are derived from `Combat/goblin-appearance.ts` (`GOBLIN_APPEARANCE`: green skin, cat eyes, bald, height at the rig's minimum) and `Combat/evil-wizard-appearance.ts` (`EVIL_WIZARD_APPEARANCE`: sallow, red-eyed, white-maned, purple-robed, height at the rig's maximum) through the same `character-metrics.ts` helpers a player's hitbox uses. A mob with a `ranged_attack` (`IMobRangedAttack`: `spell_id`, `cast_height`, `keep_distance`) hurls that spell's projectile instead of swinging, carrying its `attack_damage`; `held_item_type_id` names the item the client draws in a rig-wearing mob's hand (the wizard's `fire_staff`); `equipment` is the loadout a rig-wearing mob wears through the player equipment system (`@/Equipment`, see `inventory-and-items`) — the wizard's purple cloth set and a `wizard_hat` dyed to match, the goblin's `leather_tunic` over bare feet — and `getMobEquipmentLoadout(def)` falls back to the starter outfit in the appearance's default colours for a mob without one. `spawn_weight: 0` keeps a mob out of the ambient roll — the evil wizard only appears as a wizard totem's garrison (see `world-structures`). `loot` is the drop table rolled when one dies (`Inventory/item-drops.ts`; goblins carry arrows and the odd bow — see `archery` — and, raiders of farms, the odd hoe and pouch of wheat seeds — see `farming`). |
| `Combat/mob-spawn-pool.ts` | Which types the ambient spawner rolls between: `getMobSpawnLight(isWorldDark(state))`, `listAmbientSpawnPool(light)` (types of that light with a spawn weight), `pickWeightedMobType(candidates, roll?)`, `countMobsByTemperament` against `MOB_POPULATION_CAPS` and `hasMobPopulationRoom(definition, mobs)` (that cap and the type's own `max_per_world`, via `countMobsOfType`), `MOB_SPAWNING_TEMPERAMENTS` (which temperaments each world `mob_spawning` setting lets in: `standard` both, `peaceful` only `passive`, `no-mobs` none; `isMobTemperamentAllowed`, `allowsAnyMobs`), and `getMobSpawnShare` (a type's share of its light's pool — what the wiki quotes). The light comes from `Atmosphere/world-light.ts` (`isWorldDark`: the daylight factor of `state.daylight_cycle`, 0 in a cavern or with no phase, × the weather's light multiplier, below `DARKNESS_LIGHT_LEVEL`; see `worlds-and-admin`). |
| `Combat/mob-variants.ts`, `weighted-pick.ts` | Mob variants: `listMobVariants`, `getDefaultMobVariant`, `resolveMobVariant(definition, variant_id)` (an unknown or missing id resolves to the default), `rollMobVariantId(definition, roll?)` (weighted), `getMobVariantShare`, and `createMobVariantIdSchema` (the id's shape, `MOB_VARIANT_ID_PATTERN`). A variant is purely cosmetic — stats, AI and hitbox never read it. `weighted-pick.ts` (`pickWeighted`, `getWeightedShare`) is the roll both the spawn pool and the variants use. |
| `Combat/CombatEntityRef.ts` | `TCombatEntityRef` (`{ kind: "player", uid }` \| `{ kind: "mob", mob_id }`), its zod schema (shared by the damage/heal events and the projectile owner) and `isSameCombatEntity`. |
| `Combat/ServerMobState.ts`, `ServerProjectileState.ts` | Zod schemas for the `mobs` and `projectiles` records in the game state (a mob's optional `variant_id` is the look it spawned in; `far_from_players_since_tick` is its despawn clock; `wander_idle` marks a wandering stretch spent standing still; `fleeing` — the attacker's ref, where it was last seen and the tick of the latest hit — is a passive mob's flight; a structure guard's `home_position` and `structure_site_key`, see `world-structures`); `projectileTypeIds` lists one projectile type per projectile spell plus the `arrow` (loosed by bows; an arrow also carries a `gravity`, the `skill_tree_id` its hits train (see `skill-trees`) and the `drop_item_type_id` it leaves where it lands — see `archery`), `projectileImpactSchema` is the damage-or-heal payload a projectile carries, and `owner` is the entity ref (player or mob) that launched it — the one entity it can never strike, and the source credited when it lands. |
| `Combat/combat-math.ts` | Melee arc, projectile sweep and aim math. |
| `Combat/projectile-flight.ts` | Exact flight under a projectile's `gravity` (0 for spells): `getProjectilePositionAt` / `getProjectileVelocityAt` / `stepProjectileFlight`, shared by the server's per-tick steps and the client's extrapolation so an arrow's arc agrees on both. |
| `Combat/character-metrics.ts` | Re-exports `getSpellCastHeight` / `getPlayerHitboxRadius` / `getPlayerHitboxCenterHeight` from `player/character-metrics.ts`: derived from the rig the appearance is drawn on (its rig style and body type) × its height — the chest for casts, a sphere from the ankles to the neck for the hitbox. Called with `state.player_appearances[uid]`; see the `character-and-camera` skill. |
| `Combat/CombatLogEntry.ts` | The combat log the builder drains per tick. |
| `GameState/simulation/apply-melee-attack.ts` | The strike (`melee-strike-source.ts`: the named weapon's own strike or a learned technique bound to it — see `skill-trees`, "Weapon abilities"; a request with no slot is a plain `swing`; anything else is ignored) resolved through `resolveMeleeStrike`: its arc in front of the attacker hits mobs and players, damage scaled by Attack, cooldown from the strike; a strike with a tree grants it `getMobHitExperience` per mob hit. |
| `GameState/simulation/apply-cast-spell.ts`, `spell-effects.ts` | The focus in the request's `inventory_slot` must be able to cast the spell (`canItemCastSpell`: its own spells, or a learned one bound to it); mana (× the school's mana multiplier) and cooldown (× its cooldown multiplier) gated; then per `effect` (`spell-effects.ts`): `launchSpellProjectiles` spawns one projectile per fan offset (`getFanYawOffsets`) from `player-projectile-origin.ts` (the chest-height origin and aim clamps a bow shares), each stamped with the stat-and-skill-scaled `impact`, hit radius, `gravity`, `scale` and the school's `skill_tree_id`, so flight simulation never knows who cast it; `applySelfHeal` heals the caster (training life magic by what it restored); `applySelfRegen` stacks a `health_regen`. Self-heals are ignored, mana kept, at full health. |
| `GameState/simulation/flower-field-cells.ts`, `flower-field.ts` | The Flower Field effect. `listFlowerFieldCells(state, chunk_size, center, radius)`: the empty cells resting on *level* `GRASS` / `DRY_GRASS` (`FLOWER_FIELD_TERRAIN_TYPES`, the highest loaded surface over each cell centre, found through the terrain's chunk index) within the radius of the caster and no further above or below — none, and `resolveSpellCast` keeps the mana. `planFlowerField(cells, effect, random)` (pure): up to `max_flowers` random cells, `clumps` random kinds from the spell's `flowers`, each cell the kind of its nearest clump heart (the first chosen cells), so a field grows in drifts. `growFlowerField` sets each block and logs it through `ICombatSimulationOpts.logBlockEdit` (the builder wires it to the block edit log, so the flowers are broadcast as `blockPlaced` and persisted like placed ones; without it nothing grows). Trains nothing — no health is restored. |
| `GameState/simulation/apply-healing.ts` | `healPlayer` / `healMob`: the counterparts of the damage helpers — restore up to the amount, capped at the target's maximum (a mob's from its type), log `entityHealed` only when something was actually restored, and return it. Defense plays no part. |
| `GameState/simulation/simulate-mobs.ts` | `decideMobIntent` per temperament. Passive: flee (`mob-fleeing.ts`: `startMobFleeing`, called by `damageMob` when an animal survives a hit, and `getMobFleeHeading`, straight away from the attacker's live position until `MOB_FLEE_SECONDS` after the latest hit) or wander, never aggro. Hostile: wander → aggro → chase → attack: melee mobs close to `attack_range` and swing; ranged mobs close to `attack_range`, fire (`mob-ranged-attack.ts`: `launchMobProjectile` spawns the spell's projectile from the mob's `cast_height` straight at the target's hitbox centre, owned by the mob) and back away from anyone inside `keep_distance`. Wandering (`mob-wander.ts`) re-rolls the heading every few seconds and, by the type's `wander_idle_chance`, whether to stand still for the stretch; a wandering guard past `STRUCTURE_GUARD_LEASH_RADIUS` from its `home_position` heads home. `mob-movement.ts` holds the ground-locked step and the yaw/distance helpers. |
| `GameState/simulation/simulate-projectiles.ts` | Steps each projectile along its flight (`stepProjectileFlight`) and sweeps against entities/terrain/solid blocks; the first entity struck gets the projectile's `impact` (`applyProjectileImpact`: damage or heal, mob or player). A projectile with a `skill_tree_id` grants its owner skill experience for the damage it deals a mob, or for the health it restores to a player; one with a `drop_item_type_id` that hits the ground leaves that item there. |
| `GameState/simulation/spawn-mobs.ts` | Spawns near living players on an interval unless the world's `mob_spawning` (from its `worlds` row; `DEFAULT_MOB_SPAWNING` for the default world) lets no mob in (`no-mobs`, which also accrues no spawn debt): rolls from the spawn pool of the world's current light (the monsters only in the dark, the animals — and the odd bear — only by day) less any temperament the setting keeps out (a `peaceful` world's monsters and bears — so it spawns grazing animals by day and nothing at night); a roll landing on a type with no population room (`hasMobPopulationRoom`) spawns nothing that time, so a rare type stays as rare as its weight however full the rest is. The mob is built by `create-spawned-mob.ts` (`createSpawnedMob`, shared with the garrisons: full health, standing still, a `variant_id` rolled from its type's variants) and placed with `mob-spawn-placement.ts` (`findMobSpawnSpot`: a spot in the ring around a random living player that is at least `MOB_SPAWN_MIN_RADIUS` from *every* living player, up to `MOB_SPAWN_PLACEMENT_ATTEMPTS` tries; none clear, no spawn this time). Structure garrisons are posted separately by `spawn-structure-garrisons.ts` (see `world-structures`). |
| `GameState/simulation/apply-set-mob-spawning.ts` | `applyMobSpawningSetting`: the admin `/mobs` command (`setMobSpawning`, see `worlds-and-admin`) applied in the tick — writes `state.mob_spawning`, resets the spawn timer, and removes every mob whose temperament the new setting keeps out (`peaceful`: the monsters, guards included, while the animals stay; `no-mobs`: everything), logging each as `mobDespawned` (`despawned`) so clients drop them without a death effect. |
| `GameState/simulation/despawn-distant-mobs.ts` | Runs before spawning each tick in worlds whose `mob_despawning` is `distant` (the default; `never` worlds keep mobs until killed for dungeon-style clears): a mob farther than `MOB_DESPAWN_DISTANCE` (horizontally) from every player in the world — dead ones waiting to respawn included — starts a timer; back in range clears it; `MOB_DESPAWN_AFTER_SECONDS` of it logs `mobDespawned` with reason `despawned` (no death effect on the client) and frees the slot under the cap. An empty world drains its mobs the same way. By daylight (`isWorldDark` false) a creature of the dark — `spawns_in: "darkness"`, not a guard — counts as distant from `MOB_DAYLIGHT_DESPAWN_DISTANCE` (`getMobDespawnDistance`), so the night's monsters nobody is fighting melt away at dawn. The setting is plumbed exactly like `mob_spawning` (`DEFAULT_MOB_DESPAWNING` for the default world; see `worlds-and-admin`). |
| `GameState/simulation/apply-damage.ts` | Shared damage helpers (`damageMob` returns what it dealt and whether it killed, sends a surviving animal fleeing from the source (`startMobFleeing`), and fires `onMobKilled` — wired by the builder to `dropMobLoot` in `apply-mob-loot.ts`); player damage is mitigated by Defense and then by the victim's damage-reduction skills (`resolveBodyModifiers`, the stamina tree's Hardy); deaths reuse the respawn flow and fire `IApplyDamageOpts.onPlayerKilled` (as does `/suicide`), which the builder wires to spilling the victim's inventory per the world's `inventory_on_death` rule — see the `inventory-and-items` skill, "Death". |
| `GameState/simulation/apply-suicide.ts` | The chat's `/suicide` (`suicide` event, discrete like combat): kills a living player outright, unmitigated by Defense; ignored for dead or unspawned players. |
| `GameState/simulation/combat-simulation-opts.ts` | `ICombatSimulationOpts`: state, config, living-player snapshot, `log` callback — every simulation function is a plain function of these so it can be tested alone; `game-state-builder.ts` keeps one-line methods handing it that context. |
| `GameState/ground-sampler.ts` | Cached-per-terrain ground sampling shared by mobs, projectiles and players. |

Player state carries `mana` / `max_mana` (config `max_mana`, scaled per player
by stats) plus melee/cast cooldown ticks. Tests: `GameState/Combat.test.ts`, `GameState/AmbientMobs.test.ts` (spawning by the light, placement clear of every player, the dawn despawn, the animals), `GameState/Bears.test.ts` (daytime spawning under the bear's own cap, in its coats; charging; loot), `Combat/mob-spawn-pool.test.ts`, `Combat/mob-variants.test.ts`, `Atmosphere/world-light.test.ts`,
`Combat/Spell.test.ts`, `apps/lorahworld-server/src/game-loop/GameTickCombat.test.ts`.

## Wire flow

Combat actions are discrete socket events (movement is coalesced per tick,
so an "attack" flag would drop swings): `meleeAttack` (camera yaw, the
weapon's `inventory_slot` and the `strike_id` selected on the ability bar)
and `castSpell` (`spell_id`, the focus's `inventory_slot`, yaw + pitch) are
validated, uid-stamped and queued (see `socket-events`). Everything combat does goes into the combat
log, which `post-tick-broadcast.ts` turns into `projectileSpawned` /
`projectileRemoved` / `entityDamaged` / `entityHealed` / `mobStateUpdated` (carrying the mob's `variant_id` when its type has variants) / `mobDespawned`
and the per-tick `playerStateUpdated` (health + mana with per-player maxima,
the stat block, and `health_regen_remaining` while eaten food is still
mending the player — see `inventory-and-items`). **Spells and strikes are data, not events**: adding either never adds a
socket event; a projectile's `scale` (and `gravity`) ride on
`projectileSpawned`.

## Client (`apps/lorahworld-client/src/`)

| File | Role |
| --- | --- |
| `game/controls/useCombatControls.ts` | Left click while pointer-locked uses the equipped item by its `use_action` — with the ability selected for it on the ability bar (R; `game/abilities/held-ability.ts`, see `skill-trees`): `melee` → `meleeAttack` with the slot and strike, `spell` → `castSpell` with the slot (mana and cooldown gates through `getSpellManaCost` / `getSpellCooldownSeconds`), `bow` → hold to draw and release to loose (`game/archery/bow-draw-controller.ts`, see `archery`; right click lowers a drawn bow), `place_block` / empty hand → block edits. Right click casts a spell focus's `secondary_spell_id` if it has one (the healing staff's mend; skipped locally at full health, as the server would refuse it). Both clicks share one local cast cooldown, mirroring the server's single `cast_ready_tick`. Plays the sound and triggers the one-shot animation locally at click time. |
| `game/hooks/useHandleCombatEvents.ts` | Feeds `game/stores/useMobsStore.ts`, `useProjectilesStore.ts`, `useCombatEffectsStore.ts`, `usePlayerStatesStore.ts`; flashes the damage vignette and plays `take_damage` when the local player is hit; on `entityHealed` spawns a `heal_glow` on whoever was mended and plays `healed` when that is the local player. |
| `game/world/mobs/mob-models.ts` | Client mob model registry per mob type (`SlimeModel.tsx`, `ImpModel.tsx`, `GoblinModel.tsx`, `EvilWizardModel.tsx`, and the animals `DeerModel.tsx` — trots with its speed, bows its neck to graze standing still — `RabbitModel.tsx` — hops with its speed, twitches its ears sitting — and `BearModel.tsx` — lumbers with its speed, swaying, head low at a charge, and roots about nose-down standing still; all read the `movementRef` through the pure, tested `animal-gait.ts`), read by `MobRenderer.tsx` and the wiki's mob previews. `DeerModel` draws itself `DEER_BODY_SCALE` times its own measurements (its stride and health bar height scale with it). A type with variants draws each in its palette from `animal-palettes.ts` (`RABBIT_PALETTES`, `BEAR_PALETTES` — `Record`s over the common package's variant id unions, so a new variant fails to typecheck until it has one — read through `getRabbitPalette` / `getBearPalette`, which fall back to the default variant's palette for a missing or unknown id). Mobs dead-reckon like remote players and carry `MobHealthBar.tsx` (the shared `BillboardHealthBar`). `MobModelProps` gives a model the `bodyMaterialRef` to flash on damage, in the game scene a `movementRef` (the mob's latest snapshot) for models that animate with movement, and the `variant_id` it wears (`Mob.tsx` reads it from `useMobsStore`; the wiki's preview from its variant picker). |
| `game/world/mobs/GoblinModel.tsx` | A mob wearing the **player character rig**: renders `CharacterModel` with `GOBLIN_APPEARANCE` and the mob type's `equipment` loadout (`getMobEquipmentLoadout`), hangs `GoblinHorns.tsx` in the rig's `headAccessory` slot (horns laid out in head space by the pure `goblin-rig.ts`, which also derives `GOBLIN_HEALTH_BAR_HEIGHT` to clear the horn tips off `createPlayerModelShape(GOBLIN_APPEARANCE)`) and points the `headMaterialRef` at the mob's `bodyMaterialRef` so the head flashes. When given a `movementRef` it mounts `MobRigAnimator.tsx` — `useCharacterAnimations` + `useCharacterAnimationsController`, with the mob's `appearance` so the clips built for its rig style play — so the goblin idles, walks and runs with the character's own clips; the wiki preview (no clips store, no ref) shows it at rest. See `character-and-camera` for the rig's accessory slot. |
| `game/world/mobs/EvilWizardModel.tsx` | The evil wizard on the player rig: `CharacterModel` with `EVIL_WIZARD_APPEARANCE` and the type's `equipment` — its robes and pointed hat are worn items, the hat drawn by `game/equipment/wearables/WizardHatModel.tsx` exactly as it would be on a player — and the mob type's `held_item_type_id` as `heldItemTypeId` so the staff rides the hand; `wizard-rig.ts` derives `EVIL_WIZARD_HEALTH_BAR_HEIGHT` from the loadout through `getDressedRigHealthBarHeight`. `MobRigAnimator` takes a `heldItemCarryWeightRef` so the carry pose blends with the clips like a player's. |
| `game/world/projectiles/projectile-models.ts` | `PROJECTILE_MODELS`: in-flight model (`FireballProjectile.tsx`, `WaterballProjectile.tsx`, `WindGustProjectile.tsx`, `RockBlastProjectile.tsx`, `HealingOrbProjectile.tsx`) + impact burst per projectile type, read by `ProjectileRenderer.tsx` and `useHandleCombatEvents`. Projectiles extrapolate their flight (straight, or the exact arc for a projectile with `gravity`) from the single spawn event (read through `useProjectile`, which the shader warm-up feeds a stand-in); the spell models place themselves through `projectile-flight-transform.ts` (`placeProjectileGroup`: the gravity-aware position and the spell's `scale`, so an ember is a small fireball and a tossed boulder arcs); their glow is a `PooledPointLight`, like the staffs' and the blasts' (never a raw `<pointLight>` — see `client-performance`, "Shader compiles"); the wind gust orients its whirl along its velocity, the rock blast tumbles and casts no light, the healing orb breathes with a halo of motes. |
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

**Add a spell:** add the `SpellId` (`spells/SpellId.ts`) and an entry in its
school's `spells/<school>-spells.ts` (mana cost, cooldown, icon under
`public/spells/`, `governing_stat`, `skill_tree_id`, and its `effect`: a
projectile config with a damage or heal `impact` — optionally a fan, an arc
or another size —, a `self_heal`, a `self_regen` or a `flower_field`); then either make it a
staff's own (`use_action: { kind: "spell", spell_id }`, or a focus's
right-click `secondary_spell_id`, see `inventory-and-items`) or teach it
with an ability skill in the school's tree (see `skill-trees`; `Spell.test.ts`
insists on exactly one of the two); draw its icon as a sprite in the
client's `game/world/textures/spell-sprites.ts` and re-run
`scripts/render-item-icons.ts`;
if it needs a new projectile type, add the id to
`projectileTypeIds` in `ServerProjectileState.ts`, a `CombatEffectKind` for
its impact with an `EFFECT_STYLES` entry, and a `PROJECTILE_MODELS` entry
with a model component. A new *kind* of effect (a buff, an area effect) is a
new member of the `SpellEffect` union plus a `case` in `resolveSpellCast`
(and a function in `spell-effects.ts`), in the client's gate in
`useCombatControls` if it is refused at full health, and in the wiki's
`describeSpellPower` / `describeSpellEffect` and `describeSpellPayload`
(`game/abilities/ability-summary.ts`). Spell icons are 16×16 pixel-art PNGs
under `public/spells/` (the staves' own: hand-made, the elemental four and
the healing orb sharing one comet silhouette recolored per element, the
mend a heart; the taught ones: rendered from `spell-sprites.ts`). The
wiki's `/docs/spells` and the stat page derive everything else.

**Add a mob:** add a `MOB_TYPES` entry (stats; its `temperament` and
`spawns_in` light — an animal goes in `animal-mob-types.ts` on the shared
passive base; a hostile creature can come out by day, as the bear does, and
a `max_per_world` keeps a rare one rare; `variants` give it cosmetic looks,
each needing a palette in the client's `animal-palettes.ts` (export the
variant list `as const` with its id union, as `BEAR_VARIANTS` does); a `ranged_attack` naming a projectile spell makes it hurl
that projectile instead of swinging, and `spawn_weight: 0` reserves it for
structure garrisons), a model component
registered in `mob-models.ts`, and any AI difference in `simulate-mobs.ts`; a `loot` table makes it drop items when killed. `/docs/mobs`
renders a live turntable from the registry, and `wiki-stats.test.ts` and
`mob-spawn-pool.test.ts` pin the spawn shares (per light), so adjust them
when weights change. A humanoid mob can reuse the
player rig the way the goblin does: define its appearance in common (so the
hitbox derives from its rig and height), give the type an `equipment`
loadout (clothes and hats are worn items — add a wearable item type rather
than mob-specific geometry), render `CharacterModel` with both, put any
geometry that is not an item (horns) in `headAccessory`, and mount
`MobRigAnimator` (with the appearance) when a `movementRef` is supplied.

**Add a melee strike (a technique):** a `MeleeStrikeId` and `MELEE_STRIKES`
entry (numbers, icon, `skill_tree_id`), a sprite in `strike-sprites.ts`
(re-run the icon script), and either a weapon that makes it on its own
(`use_action: { kind: "melee", strike_id }`) or an ability skill that
teaches it (see `skill-trees`). The swing animation and sound are shared.

**Add a stat-scaled effect:** see the `player-stats` skill.

**Add a movement effect (frictionless dash, ice skating, slow):** set the
player's `friction_multiplier` in `state.player_states[uid]` (0 =
frictionless, 1 = the world's friction; see the `worlds-and-admin` skill) and
restore it when the effect ends; it already reaches the client's prediction
engine through `playerStateUpdated`.

Rebuild the common package before testing the apps.
