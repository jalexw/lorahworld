---
name: archery
description: Lorahworld's archery — the bow registry (hunting bow, longbow) and consumable arrows, the server-timed bow draw and release, arrow projectiles that arc under gravity and drop back as pickups where they miss, goblin loot that supplies bows and arrows, the archery skill tree's effect on a shot, and the client side — the bow draw controller, the flexing bow model, the upper-body draw/release animations, the first-person aim, facing the aim, the aim zoom, the charge ring, flying arrows and the editor preview. Use when the user mentions bows, arrows, archery, drawing or loosing, ammo, arrow drop or arc, the charge ring, or adding a bow or ammo type. For experience, levels, skill points and the skills dialog see the `skill-trees` skill.
---

# Archery

Bows are items whose use action draws and looses arrows from the inventory.
The draw is timed by the server, arrows are projectiles that arc under
their own gravity, and every shot is tuned by the **archery skill tree** —
the first tree of the generic skill tree system, which has its own skill
(`skill-trees`). This skill covers everything about the bow itself.

## Common (`packages/lorahworld-common/src/Archery/`, `@lorahworld/common/Archery`)

| File | Role |
| --- | --- |
| `BowDefinition.ts`, `bows.ts` | `BOWS`: per bow the `draw_seconds` to full draw, `damage` and `arrow_speed` at full draw, and the `ammo_item_type_id` it shoots (`hunting_bow` 0.8 s / 16 / 34, `longbow` 1.3 s / 28 / 46, both `arrow`). |
| `archery-constants.ts` | `ARROW_GRAVITY` (9 — gentler than the world's 25, so shots read as arcs, not lobs), `ARROW_HIT_RADIUS`, `ARROW_LIFETIME_SECONDS`, `BOW_MIN_DRAW_FRACTION` (a flick of the button does not shoot), `BOW_MIN_ARROW_SPEED_FRACTION` (the weakest shot's speed), `VOLLEY_SPREAD_RADIANS`, `MIN_BOW_DRAW_TIME_MULTIPLIER`. |
| `archery-modifiers.ts` | `resolveArcheryModifiers(skills)`: the archery modifier totals (`sumSkillModifiers`, see `skill-trees`) as the multipliers a shot uses; `NEUTRAL_ARCHERY_MODIFIERS` without skills. The one place archery reads skills. |
| `bow-shot.ts` | Pure shot math: `getBowDrawSeconds` (Steady Draw, floored), `getBowDrawFraction`, `canLooseAtDrawFraction`, `computeArrowShot` (damage and speed scaled by the draw, Honed Arrowheads, Far Shot, Deadeye at full draw; gravity cut by Sharpshooter; Volley's arrow count — or null below the minimum draw) and `getVolleyYawOffsets`. |
| `ammo.ts`, `bow-items.ts` | `findAmmoSlot` (the first stack of the bow's ammo; count with `countItemsOfType`), `getBowForItemType`. |

Tests: `Archery/Archery.test.ts`, `GameState/Archery.test.ts` (the whole
draw → release → flight → hit → experience → loot loop in the builder),
`packages/lorahworld-game-server/src/game-loop/GameTickArchery.test.ts`.

**Items.** `Inventory/archery-item-types.ts` (`ARCHERY_ITEM_TYPES`, spread
into `ITEM_TYPES`): the bows (stack of one, `use_action: { kind: "bow", bow_id }`
— gear, so they survive a resources-only death spill) and `arrow` (stack of
64, no use action: ammo is a resource). Icons are sprite recipes in the
client's `game/world/textures/archery-sprites.ts`, rendered by
`scripts/render-item-icons.ts`.

## The draw is timed by the server

`startDrawingBow { inventory_slot }` records `player_states[uid].bow_draw`
(`bow_id`, slot, `started_tick`), replacing any draw in progress;
`releaseBow { fire, yaw, pitch }` clears it and — when `fire`, the bow is
still in that slot, the draw passed `BOW_MIN_DRAW_FRACTION` and there is an
arrow — measures the ticks drawn into a fraction
(`GameState/simulation/apply-bow-actions.ts`). The shot spends one arrow
(unless Fletcher's Thrift's roll, `opts.random`, keeps it; logged as an
`inventoryUpdated`) and looses `computeArrowShot`'s arrows from
`getPlayerProjectileOrigin` (`player-projectile-origin.ts`, the chest-height
origin and aim clamps a spell shares) along the aim, fanned by the volley
offsets. Only the first arrow of a shot carries `drop_item_type_id` — and
only if it was actually spent — so a volley or a thrifty shot can never
mint arrows. Both requests are world inputs (uid-stamped, queued like
combat; see `socket-events`).

## Arrow flight

An arrow is a projectile (`projectileTypeIds` has `arrow`) with a `gravity`,
the `skill_tree_id` it trains (`archery`) and the `drop_item_type_id` it
leaves. `Combat/projectile-flight.ts` integrates it exactly
(`getProjectilePositionAt` = p + v·t − ½·g·t² on y), so the server's
per-tick steps and the client's extrapolation from the single
`projectileSpawned` event (which carries `gravity` when non-zero) agree.
`simulate-projectiles.ts` grants the owner archery experience when the
arrow wounds a mob (see `skill-trees`, "Experience"), and an arrow striking
terrain or a block drops its `drop_item_type_id` on the floor beneath where
it struck — in a gateway under a lintel, not up on the walk —
(`origin: "projectile"`) for anyone to pick up.

## Loot

`MobTypeDefinition.loot` is a drop table (`Inventory/item-drops.ts`, the
same `IItemDropEntry` / `rollItemDrops` block drops use): goblins carry
arrows (`GOBLIN_ARROW_DROP_CHANCE` 75%, 2–5), sometimes a hunting bow (8%)
or a longbow (2%) — the game's natural source of both. `damageMob` fires
`ICombatSimulationOpts.onMobKilled`, which the builder wires to
`dropMobLoot` (`apply-mob-loot.ts`, drops with `origin: "loot"`).

## Client (`apps/lorahworld-client/src/`)

| File | Role |
| --- | --- |
| `game/controls/useCombatControls.ts` | The `bow` use action: left down begins the draw, left up releases, right click lowers a drawn bow without a shot; "Out of arrows" toast when there is nothing to nock. |
| `game/archery/bow-draw-controller.ts` | The local draw: `begin` (sends `startDrawingBow`, plays `bow_draw`, holds the `bow_drawing` clip at `playbackRate = 1 / draw_seconds` with the archer's skills applied), `release` (sends `releaseBow` with the camera aim; plays `bow_release` and the release clip, or just lowers a draw too short to shoot), `cancel` (a dialog opening, the pointer unlocking, death, the slot changing — watched per frame). Mirrors the server's timing so the charge ring, the string and the shot agree. |
| `game/archery/bow-draw-state.ts` | Pure: `getLocalBowDrawFraction`, `getBowStringPullFraction` (the string lags the raise, `BOW_DRAW_RAISE_FRACTION`), `getBowAimWeight` (up while drawn, held `BOW_RELEASE_HOLD_MS` after the shot, lowered over `BOW_AIM_LOWER_MS`). State in `stores/useLocalPlayerBowStore.ts`. |
| `game/items/bow/` | `BowModel.tsx` (limbs flexing with the pull, the string to the nock, the nocked arrow, a draw fist in first person; `computeBowPose` in `bow-geometry.ts` is the pure shape, `BOW_MODEL_SPECS` the per-bow sizes and colours) reads `HeldBowDrawContext` every frame — the local draw (`game/archery/local-held-bow-draw-source.ts`, provided by `PlayerRenderer` and `FirstPersonHeldItem`), or the editor's preview. In a third-person hand the aim slerps the bow upright in the character rig's frame, whatever angle the arm holds it at. `game/items/arrow/` is the arrow mesh and the held bundle. |
| `game/items/HeldItemGrip.ts` | `BOW_CARRY_POSE` and `BOW_FORWARD_TILT_RADIANS` (tipped forward so a carried bow reads side-on rather than as a stick in the forearm). |
| `game/character/CharacterAnimations/clips/bow-drawing.ts`, `bow-release.ts` | **Upper-body clips** (`upperBody: true`, `carriesHeldItem: false`): the legs keep playing the movement clip under them (`animation-layers.ts` / `animation-layer-pick.ts`, see `character-and-camera`), so an archer can walk while drawn. Posed numerically against the classic rig as a push-pull: bow arm extended, string hand at the jaw, torso turned side-on. `BOW_RELEASE_ANIMATION_SECONDS` in the controller must match the release clip's duration. |
| `game/items/firstPersonHeldItemPose.ts` | The first-person bow aim (`bow: { aim }`): the hand comes in to arm's length below and beside the crosshair, the arrow lying parallel to the line of sight so it reads as pointing at it; the `loose` action kicks it. |
| `game/hooks/useCharacterRotationController.ts`, `useSprintFieldOfView.ts` | While aimed the character faces the camera (strafing under the upper-body clip); the view narrows gently as the string comes back (`bowDrawFieldOfView`, `lib/CameraFieldOfView.ts`). |
| `game/world/projectiles/ArrowProjectile.tsx` | The flying arrow, extrapolated along the exact arc and pointed along its velocity; the `arrow_impact` effect in `CombatEffectsRenderer`. |
| `game/hud/archery/BowDrawIndicator.tsx` (+ `bow-draw-ring.ts`) | The charge ring around the crosshair and the arrow count while a bow is held. |
| `components/character-editor/preview-bow-draw.ts` | The editor's "Drawing a Bow" / "Loosing an Arrow" previews drive the bow's string through the same context. |
| `components/docs/bow-wiki-stats.ts`, `mob-loot-wiki-stats.ts` | The wiki's bow rows (draw time, damage, arrow speed, ammo) and the "Drops" / "Carried by" rows. |

Sounds: `bow_draw` and `bow_release` (see `client-audio`).

**Visual checks.** From the default third-person camera straight behind,
the character's head hides most of a drawn bow; an over-the-shoulder
camera offset or the character editor's side view shows it. Headless
software rendering runs too few frames to catch the 0.4 s release clip in a
screenshot.

## Recipes

**Add a bow:** a `BowId` + `BOWS` entry, an item in `archery-item-types.ts`
(`use_action: { kind: "bow", bow_id }`), a sprite recipe for its icon
(re-run `scripts/render-item-icons.ts`), a `BOW_MODEL_SPECS` entry (limb
length, radii, brace height, maximum pull, colours) and a `HeldItemModel`
line reusing `BowModel`; give it a grip in `HeldItemGrip.ts` and a source (a
mob's `loot`). The draw, the clips, the HUD and the wiki follow.

**Add an ammo type:** an item, the bow's `ammo_item_type_id`, and — if it
flies or hits differently — its own projectile type (a `projectileTypeIds`
entry, model and impact; see `combat-and-mobs`).

**Change what the archery tree does to a shot:** add or retune a skill in
`SkillTrees/trees/archery.ts` (see `skill-trees`); a new *kind* of effect
is a `SkillModifier` read in `archeryModifiersFromTotals` and applied in
`computeArrowShot` (or `resolveReleaseBow` for effects on the inventory,
like Fletcher's Thrift).

Rebuild the common package before testing the apps.
