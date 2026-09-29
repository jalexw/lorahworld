---
name: character-and-camera
description: Lorahworld's character presentation and camera — the character rig and appearance schema, the rig styles (classic, petite, chibi, plush) and the body measurements derived from the rig, height and body type, dressing the rig from equipment, hand-authored keyframe animation clips and the movement/one-shot animation controller, crouching, remote player rendering, the first-person and third-person aiming cameras and camera settings, the first-person held-item view model and handedness, character headshots, and the character editor (online/offline modes, randomize, JSON import/export). Use when the user mentions the character model, rig, rig styles or chibi proportions, body parts, appearance, height or body type, cast height or eye height, animations or clips, crouching, the camera, first/third person, over-the-shoulder, the crosshair aim ray, the view model, headshots, or the character editor.
---

# Character model, animation & camera

All client paths are under `apps/lorahworld-client/src/`; shared appearance
code is in `packages/lorahworld-common/src/player/`.

## Appearance & rig

| File | Role |
| --- | --- |
| `player/player-appearance-definition.ts`, `character-schema.ts`, `character-name-schema.ts` | Appearance schema (versioned via `CurrentCharacterAppearanceConfigVersion.ts`), the character (unique id + unique name + appearance). |
| `player/character-height.ts` | `CHARACTER_HEIGHT_SCALE` bounds and `getCharacterHeightScale` — height is **never read raw**. |
| `player/valid-body-types.ts`, `valid-hair-styles.ts`, `valid-eye-styles.ts` | Option lists. |
| `player/rig/` | **Rig styles**: `RigStyleId.ts` (`classic`, `petite`, `chibi`, `plush`; `DEFAULT_RIG_STYLE_ID` = classic), `RigProportions.ts` (every number of the rig: joint lengths, per-body-type shoulder placement, the rig-level head scale and radius, torso/arm/leg mesh radii, shoe size), one `styles/<id>.ts` per style, `registry.ts` (`RIG_STYLES`, `resolveRigStyleId(appearance)`, `resolveRigProportions`). A character's `rigStyle` appearance field picks theirs (absent/unknown = classic). The registry test pins joint order and that the cute builds have bigger heads and narrower shoulders. |
| `player/PlayerModelShape.ts`, `create-player-model-shape.ts` | Joint layout from a `RigProportions` (`{ bodyType, rigStyle }` or explicit `proportions`); `createPlayerModelShape(appearance)` resolves both off an appearance. `{ bodyType: "female" }` narrows the shoulder joints. Joint heights never depend on body type, so body type never affects physics or combat. Landmarks beyond the joints: `torsoCenter`, `chest`, `eyes`, `top`, and `rig` (the proportions, which the client's meshes read). |
| `player/character-metrics.ts` | **Every body-anchored measurement, derived from the rig** (× the height scale): `getSpellCastHeight` (chest), `getCharacterEyeHeight`, `getCharacterCrouchEyeDrop`, `getCharacterStandingHeight` (head top), `getCharacterCrouchingHeight` (head top in the crouch pose), `getPlayerCollisionBody` (the movement collision box: as tall as the standing height, the crouching height while crouched, `PLAYER_COLLISION_RADIUS` wide — see `movement-physics`), `getPlayerBodyHeight` (neck; the portal samples), `getPlayerHitboxCenterHeight` / `getPlayerHitboxRadius` (a sphere from the ankles to the neck), `getThrownItemReleaseHeight`, `getDeathDropReleaseHeight`. `Combat/character-metrics.ts` re-exports the combat slice. There are no hand-typed height constants left: retune a rig style and everything follows. |
| `player/crouch-pose.ts` | The crouch's shared angles (`CROUCH_THIGH_ROTATION_RADIANS`, `CROUCH_KNEE_BEND_RADIANS`, `CROUCH_TORSO_LEAN_RADIANS`) and `getBentLegAnkleRise` / `getCrouchHipDrop` / `getCrouchEyeDrop`, which the crouch clips and the first-person camera both derive from. |
| `game/character/CharacterModel/` | The rig: `CharacterModel.tsx` (renders inside one uniformly height-scaled group and provides the per-appearance shape — `new PlayerModelShape({ bodyType, rigStyle })` — through `BaseCharacterModelJointsContext`; takes an `equipment` loadout and paints the body parts from it, see "Dressing the rig" below), `Torso.tsx` / `Arm.tsx` / `Leg.tsx` / `Shoe.tsx` (mesh radii read off the shape's `rig` proportions, per body type; colours are nullable — null paints skin, a bare foot is the shoe shape in skin), `Head.tsx` (head sphere scaled by the rig's head scale × the appearance's `headScale`, + `Eyes.tsx`, `Glasses.tsx`, `Hair.tsx`, the worn head item's model, plus an `accessory` slot in head space and a `headMaterialRef` on the head sphere — surfaced as `CharacterModel`'s `headAccessory` / `headMaterialRef`, used by mobs that wear the rig such as the goblin's horns and damage flash; see `combat-and-mobs`), `CharacterBodyPartEnum.ts` (named rig groups clips target), `character-rig-name.ts` + `measureCharacterModelTop.ts` (measured rig top for the overhead health bar). |
| `game/character/CharacterModel/eye-style-registry.ts`, `eye-layout.ts`, `glasses-geometry.ts` | Eye styles as data (see below) and the glasses fitted around them. |
| `game/character/CharacterModel/hair-style-registry.ts` (barrel over `hair-styles/`), `hair-geometry.ts` (barrel over `hair-geometry/`) | Hair styles as data (see below) and the shell/skirt/strand builders they are made of. |
| `game/equipment/` (client) | `wearable-models.ts` (`HEAD_WEARABLE_MODELS`: the model and head-space `top_y` of every head-worn item — `wearables/WizardHatModel.tsx` + `wizard-hat-geometry.ts`, `StrawHatModel.tsx` + `straw-hat-geometry.ts`), `rig-headroom.ts` (`getDressedRigHealthBarHeight(appearance, loadout, extraHeadSpaceTop?)`: the arithmetic health-bar anchor over a hat or horns, used by the mobs). See `inventory-and-items` for the equipment system itself. |

**Everything body-anchored is derived from the rig**, never a constant: a
rest-pose landmark of `createPlayerModelShape(appearance)` (the rig style
and body type) times the appearance's height scale. That covers the spell
cast height and hitbox, the block-placement crush check, the first-person
eye level and crouch drop, the third-person aim ray, the block-targeting
ray, headshot and editor framing, and the overhead health bar fallbacks.
The uniform parent scale is what keeps hand-authored clips honest (their
position tracks scale with the limbs) and scales held items with the hand;
the crouch clips' position tracks are additionally *built per rig style*
(below), because a stubby chibi leg squats less far than a classic one.

### Rig styles

The cute builds (`petite`: slimmer, narrower shoulders, a slightly bigger
head; `chibi`: a head a third of the standing height, stubby limbs;
`plush`: an extra-chibi toy build) are proportions data, not separate
rigs: the same joints, meshes, clips, hair and eye styles, laid out from
their `RigProportions`. The rig's head scale multiplies the whole head
space, so hair and hats grow with a chibi head (the `long` hair skirt
reaches the ground on `plush`). A player picks theirs on the editor's Body
tab ("Build"); `randomCharacterAppearance` rolls one and the "Lorah" preset
is on `chibi`. Mobs keep the rig style of their common appearance. **Adding
a style:** add the id to `rigStyleIds`, a `styles/<id>.ts`, key it into
`RIG_STYLES`; the registry test, the editor buttons and the clip builds
pick it up. Ids are persisted in saved characters, so never rename one.

### Dressing the rig

`CharacterModel` takes an `equipment` loadout (`EquipmentLoadout` from
`@lorahworld/common/Equipment`: per slot the worn item type and its dye):
`resolveOutfitColors` turns the torso / legs / feet pieces into the
shirt, pants and shoe paint (null = bare skin; no shoes at all), and the
head piece's model from `HEAD_WEARABLE_MODELS` is hung in head space beside
any `headAccessory`. Omitted, the rig wears the starter outfit dyed the
appearance's *default* `shirtColor` / `pantsColor` / `shoeColor` — those
appearance fields never paint the rig directly any more. `PlayerRenderer`
and `MultiPlayerRenderer` pass the live equipment from
`game/stores/useEquipmentStore.ts`; the mobs pass their type's loadout; the
editor passes its try-on; headshots and the wiki fall back to the starter
outfit. The first-person sleeve (`FirstPersonHeldItem.tsx`) is the worn
torso piece's colour too.

### Eyes and glasses

Eye sockets live in `eye-layout.ts` (`EYE_SOCKET_*`, head space, +z is the
face). Every style in `eye-style-registry.ts` is authored in *unit eye
space* — an eye of size 1 centred on its socket whose eyeball reaches
`EYE_FRONT_Z` — as memoized, shared geometry: an eyeball, an optional
`iris` (`{ getGeometry, z }`), a pupil placed at the style's `pupilZ`
(black), an optional skin-coloured lid (`sleepy`), and an `extent` (how far
the eyeball reaches from the socket). A style **with an iris** is drawn as
a white eyeball (the sclera, `SCLERA_COLOR` in `Eyes.tsx`), the iris in the
appearance's eye colour, the black pupil on top, and a small white
catchlight on the pupil's upper edge (`getEyeHighlightGeometry` /
`getEyeHighlightPosition`, the same offset on both eyes) — so pupils read
as pupils rather than beads on a coloured ball; `round`, `oval`, `sleepy`
and `square` have one. A style **without** paints the whole eyeball in the
eye colour: `cat` (the goblin's yellow slit eye), `star` and `heart`. The
registry test pins that an iris style's layers each show in front of the
one beneath, that each disc is smaller than the last, and which styles
have an iris.
`Eyes.tsx` scales that whole space by the appearance's `eyeSize`, so the
pupil stays on the surface of a big eye instead of sinking inside it (the
old fixed-size pupil did). `EYE_STYLE_REGISTRY` is a `Record<EyeType, …>`,
so a new id in common's `valid-eye-styles.ts` is a client type error until
it has a definition; the registry test then pins that the pupil pokes out
past the eyeball (and past the iris, where there is one), that the eyeball
reaches the shared front plane, and that `extent` is honest. Styles: `round`, `oval`, `star`, `heart` (flat extruded
outlines), `cat` (slit pupil), `square` (blocky), `sleepy` (drooping lid).

`hasGlasses` draws `Glasses.tsx`: `getGlassesLayout` sizes the lens rings
from the style's `extent × eyeSize` (capped at `MAX_LENS_RADIUS` so they
never cross the nose) and floats the lens plane just in front of the
eyeballs; the frame (rings, bridge, temples back to the sides of the head)
and the tinted lens discs are merged geometries built per character and
disposed on change. The editor's glasses toggle is in the "Extra" tab.

**Adding an eye style:** add the id to `valid-eye-styles.ts` (common; rebuild
it), add an `EyeStyleDefinition` to `EYE_STYLE_REGISTRY`, run the registry
test. The editor's style buttons and "Randomize Character" walk
`validEyeTypes`, so nothing else changes.

### Hair

Hair is authored in *head space* (the head is a sphere of radius 0.7 at the
origin, +z is the face) and rendered by `Hair.tsx` as **one mesh per
character** from `HAIR_STYLE_REGISTRY` — a `Record<HairStyle, …>` keyed by
common's `valid-hair-styles.ts`, so a new id is a client type error until it
has a definition. Each `HairStyleDefinition` has an `id`, the editor's button
`label`, a one-line `description` and a memoized `getGeometry` returning one
merged `BufferGeometry` (or null for `bald`) shared by everyone wearing the
style (`dispose={null}`).

`hair-style-registry.ts` is only a barrel over `hair-styles/`: the
`HairStyleDefinition` type and `memoizeGeometry`, `shared.ts` (the cap and
flat shell radii, the gathered hairline, `buildCurlClumps`), **one module per
style** (`short.ts`, `buzz.ts`, … `bald.ts`) and `registry.ts`, which keys
them into the record. Likewise `hair-geometry.ts` is a barrel over
`hair-geometry/` (`head-space`, `hairline`, `solid-sheet`, `shell`, `skirt`,
`strands`, `tail`, `merge`) — the toolkit every style is built from:

- `createHairShellGeometry` — a cap over the scalp with a `Hairline` (polar
  angle the hair reaches, per azimuth: `createSymmetricHairline` /
  `createAsymmetricHairline` from degree keyframes; `NATURAL_HAIRLINE` is the
  forehead-temples-nape default) and a `ShellRadius` (`constantRadius`,
  `domedRadius` for volume on top, or any `(theta, phi) => r`). The shell is a
  solid slab (outer face, buried inner face, walled edge) so the cut never
  shows an open rim. An `arc` restricts it to a strip (the mohawk's crest).
- `createHairSkirtGeometry` — hair hanging from the hairline around the
  sides and back (`bob`, `long`), with per-azimuth bottom height/radius.
- `createHairSpikeGeometry`, `createHairStrandGeometry`,
  `createHairClumpGeometry`, `createHairTailGeometry` (beads along a
  Catmull-Rom curve) — spikes, dreadlocks, curls, ponytails/pigtails/bun.
- `forEachRingDirection` walks a `HairRing` (evenly spaced points at one
  polar angle, with a `frontalGap` that keeps clumps off the face).

Styles: `short` (default), `buzz`, the faded cuts `fade`, `combover`
(parted, asymmetric top), `undercut` (disconnected top over stubble),
`slicked` and `quiff` — all built on `shared.ts`'s `SIDEBURN_HAIRLINE` and
`hair-geometry`'s `fadedRadius`, which thins a shell to `STUBBLE_RADIUS`
between `FADE_START` and the hairline around the sides and back —, `swept`
(asymmetric fringe), `spiky`, `curly`, `afro`, `dreads`, `mohawk`, `bob`,
`long`, `ponytail`, `pigtails`, `bun`, `bald`. The registry test pins that every schema id has geometry, that
it sits on the head (not floating above or sunk inside it) and that no
*visible* vertex enters the eye zone in front of the face — a fringe may come
close to the eyes but never cover them. Ids are persisted in saved
characters, so never rename or remove one.

**Adding a hair style:** add the id to `valid-hair-styles.ts` (common; rebuild
it), add `hair-styles/<id>.ts` exporting a `HairStyleDefinition` built from
the toolkit, key it into `hair-styles/registry.ts` and re-export it from the
barrel, run the registry test. The editor's hair buttons read `HAIR_STYLES`
(labels + descriptions) and "Randomize Character" walks `validHairTypes`.

## Animations (`game/character/CharacterAnimations/`)

Clips are keyframe configs in `clips/` (`idle`, `walking`, `running`,
`sprinting`, `jumping`, `crouching`, `crouch_walking`, one-shot
`attacking`, `casting`, and the upper-body `bow_drawing` / `bow_release`),
registered in `CharacterAnimationClipLoaders.ts` (which types
`CharacterAnimationClipId`) and built into three.js `AnimationClip`s by
`CharacterClipFactory/`. Registering a clip is enough for the character
editor's preview selector; a `loop: false` clip also gets a "Play again"
button (`preview-animation-replay.ts` playback counter).

Every loader in `CharacterAnimationClipLoaders.ts` is handed a rig shape;
the crouch clips are factories of it (`createCrouchingClip(shape)`,
`createCrouchWalkingClip(shape)`: their hip-drop position tracks come from
`getCrouchHipDrop` / `getBentLegAnkleRise` on that rig's leg lengths, so
the feet stay on the ground on every build — `clips/crouch-pose.test.ts`
re-derives the ankle height for every rig style) and the rest ignore it.
`loadAllCharacterAnimationClips` builds every clip once per rig style and
the `CharacterAnimationClipsStore` keeps them per style (`getClipConfig(id,
rigStyle)`, `listClipConfigs(rigStyle)`; iteration and `hasClip` read the
classic set, which is all the editor's selector needs). `useCharacterAnimations(ref,
appearance)` resolves the appearance's rig style and
`CharacterAnimationActions` builds its actions from that style's clips, so
every animated rig — players, the editor preview, `MobRigAnimator`'s
`appearance` prop — plays the clips built for its proportions.

`getDesiredMovementAnimation.ts` picks the clip from velocity + crouch
(airborne → jumping; crouching → crouching / crouch_walking; a moving
sprinter → sprinting; else idle / walking / running by horizontal speed with
walk↔run hysteresis — normal movement at `WALK_SPEED` is the `running` jog,
the walk covers setting off, coasting to a stop, slow stats and wandering
mobs) and
`game/hooks/useCharacterAnimationsController.ts` crossfades every frame
(locally predicted velocity for the controlled player). The controller only
needs an `ICharacterMovementSnapshot` (velocity, optional crouch) behind its
`movementRef`, so a mob wearing the rig animates through the same hook
(`game/world/mobs/MobRigAnimator.tsx`).
One-shot combat
clips (`clampWhenFinished`) override the movement pick for their duration:
`useCombatControls` records the action in
`game/stores/useLocalPlayerCombatStore.ts` (with an optional `playbackRate` —
a bow's draw is stretched to the archer's draw time — and an `Infinity`
duration for a draw held until release).

**Upper-body layering.** A clip with `upperBody: true` (the bow clips) takes
only the torso's rotation, the head and the arms: `CharacterAnimationActions`
also builds a `<clip>:lower_body` action of every full-body clip (just the
legs and the torso's bob, `animation-layers.ts` → `isLowerBodyTrackName`),
and `pickAnimationLayers` (`animation-layer-pick.ts`, unit tested) plays the
movement clip's lower half as the base with the upper-body clip over it —
so an archer walks, runs or crouches while drawn. A full-body one-shot still
replaces the whole pick. The controller fades out everything else and keeps
the locomotion phase across the base switch.

**Locomotion clips** (walk, jog, sprint, crouch walk) declare the
`groundSpeed` they are drawn for (`AnimationClipConfig`); the controller
plays them at `speed / groundSpeed`, clamped to
`MIN/MAX_LOCOMOTION_PLAYBACK_RATE` (`locomotion-playback.ts`), so the
stride quickens and eases with the character's real speed instead of the
feet skating. Every locomotion clip starts with the left foot planted in
front (pinned by `clips/locomotion-clips.test.ts`), so a switch between two
of them starts the new one at the outgoing one's phase
(`locomotionPhaseTime`) and the legs agree through the crossfade. A new
locomotion clip needs a `groundSpeed` and the same left-foot-first start.

A clip plays on top of the held item's *carry pose* (the weapon arm held out
to carry a staff or an axe; see `inventory-and-items`) unless its config
sets `carriesHeldItem: false` — jumping, attacking and casting do, so they
play from the plain rest pose. `useCharacterAnimations` reports the blend's
carry share as `heldItemCarryWeight` right after the mixer update; pass it
to `CharacterModel` (`heldItemCarryWeightRef`) wherever a rig is animated,
as `PlayerRenderer` and the editor preview do.

**Movement feel** comes from
`packages/lorahworld-common/src/physics/PlayerMovementTuning.ts`: normal
movement `WALK_SPEED` (6.5 units/s, a jog sized for this rig — its eyes sit
at 2.3 against a Minecraft player's 1.62, so Minecraft's 4.3 reads as a
shuffle), sprinting ×1.6 (10.4 units/s), crouching ×0.3, a sprint-jump
lunge of `SPRINT_JUMP_BOOST`, a normalised wish direction (diagonals are no
faster), a ~1.28-unit jump, weak air control that can never build more than
the target speed, and friction that sets how fast a player gets up to speed
rather than how fast they go (see the `worlds-and-admin` skill). How the
body collides with terrain and blocks is the `movement-physics` skill. Every
player speed is simulated identically by the server and the prediction, so
tuning them needs no migration — only the per-world friction lives in rows.

**Crouching** is a held input (Control / C) in `ClientControlsInput`;
`updatePlayerPosition` scales the target speed by
`CROUCH_MOVEMENT_SPEED_MULTIPLIER` on both sides and collides the shorter
crouched body; jumping still works. Under a ceiling too low to stand up in,
the physics keeps the player crouched after the key is let go (see
`movement-physics`, `player-crouch.ts`). Crouch cannot be inferred from
velocity, so it travels in `playerMoved` (the crouch the step ran with,
held or held down); remote players read it from the store, the controlled
player reads `useLocalPlayerCrouchStore` (written by `useMovementControls`
from the key or the prediction's `isPlayerCrouching`), which also eases
the first-person camera down by `FIRST_PERSON_CROUCH_EYE_DROP`.
**Sprinting** (Shift) works the same way: `sprint` in `ClientControlsInput`
counts only while pushing forward and not crouching (`isSprintingInput`),
scales the target speed by `SPRINT_SPEED_MULTIPLIER`, adds
`SPRINT_JUMP_BOOST` to a jump, and travels in `playerMoved` as `sprinting`
(`useLocalPlayerSprintStore` for the controlled player, written from the
prediction engine's `isPlayerSprinting` after each input-loop frame) so a
moving sprinter always plays the `sprinting` clip whatever their exact speed.

**Sprinting costs stamina** (`physics/SprintStamina.ts`): a sprinting step
spends `SPRINT_STAMINA_DRAIN_PER_SECOND` (10/s), any other step refills the
pool in `SPRINT_STAMINA_REFILL_SECONDS` (12.5 s from empty), and a player
who runs dry is *exhausted* — no sprinting until
`SPRINT_STAMINA_RECOVERY_FRACTION` (a quarter) of the pool is back, so they
walk rather than stutter. The pool is `SPRINT_STAMINA_BASE_MAX` (100, ten
seconds of sprint) scaled by the Stamina stat (`scaleMaxStamina`, see
`player-stats`). Stamina is movement state, like velocity:
`physics/stepPlayerMovement.ts` gates the sprint (`sprintGatedInput`) and
advances the stamina around `updatePlayerPosition`, and both the server
(`updatePlayerPositions`, storing `stamina` / `stamina_exhausted` on the
player's movement data; absent = a full pool, so every spawn starts full)
and the prediction engine (`physics/PlayerPhysicsState.ts`) step through
it. `playerMoved` carries `stamina`, `max_stamina` and `stamina_exhausted`
as of the acknowledged input (`snapshotPlayerStamina` in
`GameState/simulation/player-stamina.ts`); `useHandlePlayerMovedEvent`
hands them to `setPlayerMaxStamina` / `reconcile`, so the step a sprint
runs out on is predicted exactly (`GameState/SprintStamina.test.ts`). The
HUD's `StaminaBar` (under the mana bar in `PlayerInfoPanel`) reads the
same fields from `usePlayerMovementsStore`, dimmed while exhausted
(`hud/stamina-bar.ts`). Crouch
clips drop the torso *and* both legs (siblings in the rig) by what the bent
legs give back; `clips/crouch-pose.test.ts` re-derives the ankle height from
the model's joints.

## Remote players (`game/world/MultiPlayerRenderer.tsx`)

Every other player renders through the same controller hooks
(`game/hooks/useCharacterPositionController.ts`, `useCharacterRotationController.ts`
— model faces its velocity —, `useCharacterAnimationsController.ts`) without
a prediction engine, extrapolating from the latest `playerMoved` for at most
`MAX_REMOTE_EXTRAPOLATION_SECONDS` past the moment this client received it
(`received_at_ms` in `usePlayerMovementsStore`; the server's timestamp is
not on our clock) and lerping onto that. The controlled player is placed
straight on `IPhysicsEngine.getRenderPosition` instead: the prediction
engine interpolates between its last two fixed steps (the input loop drives
it through `step(delta, onFixedStep)` from `useSendPlayerInputs`) and glides
reconciliation corrections away (`physics/PredictionSmoothing.ts`), so no
lerp — and no lag — is needed on top. The input loop itself is a `useFrame`
at `INPUT_FRAME_PRIORITY` (`game/frameLoopPriorities.ts`), ahead of the
character transforms and the camera. Each remote player has a
`BillboardHealthBar` fed by `playerStateUpdated` (per-player `max_health`),
and fades in on mount / dissolves while dead / materializes on respawn via
`game/hooks/useCharacterOpacityFade.ts` (see `combat-and-mobs`, "Player
death").
Appearances arrive on `playerJoinedWorld` and on `worldPlayerList`
(`useHandleWorldPlayerListEvent.ts` seeds the name/appearance stores and
prunes departed players; `playerLeft` drops the movement entry, which
despawns the model).

## Camera (`lib/CameraPosition.ts`, `lib/CameraSettings.ts`, `game/camera.tsx`)

`calculateCameraPosition` takes an `ICharacterCameraMetrics` from
`getCharacterCameraMetrics(appearance)`: the eye height, the forward
offset, the crouch eye drop and the aim height, all derived from the
character's rig through `character-metrics.ts` (`game/camera.tsx` memoizes
them per appearance; `aimed-block-target.ts` derives them the same way).

Orientation: `game/stores/useCameraOrientationStore.ts` (one shared yaw, a
pitch per view mode; `game/controls/usePointerLockMouseLook.ts`). Both modes
are *aiming* views: the crosshair is at screen centre and left click fires
along yaw/pitch, so screen centre must be what the player aims at. Mouse
look is frozen while the controlled player is dead (`isPlayerDead` from
`game/hooks/usePlayerAlive.ts`, health ≤ 0 until the respawn restores it);
the pointer lock is kept so looking resumes on respawn without a re-click.

- `first_person`: camera at the character's eyes (the rig's `eyes` landmark, sinking by the derived crouch eye drop while crouching), model hidden.
- `third_person`: a follow-behind / over-the-shoulder aiming camera. Distance, height and *signed* shoulder offset (positive = right shoulder) are player settings (game menu "Camera Settings", bounded by `THIRD_PERSON_*_RANGE`, persisted in `game/stores/useCameraSettingsStore.ts`). It looks *down the character's aim ray* — starting at the metrics' `aimHeight` = `getSpellCastHeight(appearance)` (the rig's chest), so it is exactly the line a projectile flies — converging on `THIRD_PERSON_AIM_CONVERGENCE_DISTANCE`, and is held at least `THIRD_PERSON_MIN_CAMERA_HEIGHT` above the feet so aiming up never buries it. Defaults: centred, nine back, five up. Tests pin that ±1.25 shoulder offset clears the widest build.

The field of view is `BASE_FIELD_OF_VIEW_DEGREES` (50) and opens up to
`SPRINT_FIELD_OF_VIEW_MULTIPLIER` wider as the controlled player goes past
their normal top speed toward a full sprint (`lib/CameraFieldOfView.ts`,
applied by `game/hooks/useSprintFieldOfView.ts` from the predicted velocity,
eased so it never snaps). It is keyed to speed rather than the Shift key, so
a sprinter held still by a wall keeps the normal view. Drawing a bow narrows
it again as the string comes back (`bowDrawFieldOfView`,
`BOW_DRAW_FIELD_OF_VIEW_MULTIPLIER`), a gentle aim zoom.

Movement input is camera-relative (`updatePlayerPosition` rotates it by the
camera yaw); `useCharacterRotationController` still faces the model toward
its velocity, not the camera — except while a bow is up in the aim, when
it faces the camera yaw and the legs strafe under the upper-body clip. `game/controls/useKeyboardInput.ts` lets go
of every held key when the window loses focus or the tab is hidden, so a
key released elsewhere (alt-tabbing mid-sprint) never stays held. View mode toggling: `useCameraViewModeStore.ts`
+ `controls/useCameraViewKeyBindings.ts`.

## First-person view model (`game/items/FirstPersonHeldItem.tsx`)

The equipped item plus a fist and forearm (appearance skin/shirt colours) is
mounted as a child of the camera while first person is active. Which corner
it sits in is the "Primary Hand" setting (`lib/Handedness.ts`,
`game/stores/useHandednessStore.ts`) — presentation only, never sent to the
server, and not applied to the third-person rig (its clips are authored for
the right arm). All motion is the pure `game/items/firstPersonHeldItemPose.ts`
(unit tested): mirrored rest pose, walk bob paced by predicted speed,
swing/cast arcs shaped by `sin(progress·π)` replaying the same
`useLocalPlayerCombatStore` one-shot as the third-person rig, and the equip
dip fed from the swap progress. A bow in hand comes up into its own aim
pose while drawn (`bow: { aim }`, from `getBowAimWeight`), held upright at
arm's length beside the crosshair with a skin-coloured fist drawing the
string (the bow model draws it — the view has no second hand), and the
`loose` action kicks it. Grip matches the third-person hand
(`getHeldItemForwardTiltRadians`), inside a group turned a half turn about
Y so the item's +Z faces away from the camera — an axe's edge leads the
way it does in third person. The carry pose is third-person only.
See `inventory-and-items` for held item models and the swap.

## Headshots (`lib/character-headshot/`)

`renderCharacterHeadshot.tsx` draws the **real** `CharacterModel` (in the
starter outfit of the appearance's default colours) through one
shared offscreen canvas / WebGL context / R3F root (`createRoot`, which must
`extend(THREE)` itself; renders are queued one at a time because browsers
cap contexts). The scene reports its commit through a `useLayoutEffect`
(`flushSync` does not flush the initial mount) before one orthographic frame
framed by `headshot-framing.ts` (bounding box top, the appearance's rig's
shoulder joint × height scale at the bottom).
`createCharacterHeadshotDataUrl.ts` is the async entry: cached by
`characterAppearanceCacheKey.ts` (key-sorted) and lazily `import()`s the
renderer to keep three.js out of non-game bundles.
`components/character-headshot/` renders it pixelated (or "?" without a
character); `serverPlayerList` carries `character_appearance` so the lobby's
player list draws one per player (lobby-only players show "?" except the
active user's locally selected character).

## Character editor (`components/character-editor/`)

3D preview + customization tabs (`editor-tabs/`), with "Preview Settings",
"Character Data" (appearance JSON + export/import validated by the
shared schema, `lib/parseCharacterAppearanceJson.ts`) and "Presets" rows
below. Presets (`character-appearance-presets-row.tsx`) are the *complete*
appearances in `lib/character-appearance-presets.ts` ("Alex", a comb over;
"Lorah", long hair); each
card draws a `CharacterHeadshot` of the preset and "Use preset"
(`hooks/useApplyCharacterAppearancePreset.ts`) replaces every current editor
setting with it. The test pins that each preset is a full appearance built
only from the editor's own swatches and slider ranges. The
preview card's header is kept to its title and action buttons so the
viewport gets the height: everything that only configures the preview —
the animation clip selector (plus the one-shot replay button), the "Held
item" selector, the grid and auto-rotate toggles, and a second copy of the
randomize/reset appearance buttons — lives in `preview-settings-row.tsx`.
The Body tab's "Build" buttons walk `RIG_STYLE_OPTIONS` (the rig
styles); the Outfit tab holds the *default* shirt / pants / shoe colours
(what the first-join clothes are dyed) and a **Try On** section
(`editor-tabs/try-on-slot.tsx`): per equipment slot a select of every
wearable that goes there plus a dye picker for tintable ones. The
selection lives in `contexts/CharacterEditorPreviewEquipmentContext.ts`
(provider `providers/PreviewEquipmentContextProvider.tsx`), starts as the
starter outfit, and the pure `preview-equipment.ts`
(`resolvePreviewEquipment`, unit tested) turns it into the loadout the
preview rig wears — a `null` dye follows the default colour, so re-dyeing
the default shirt re-dyes the previewed shirt. Preview only: real clothes
are server-side equipment (`inventory-and-items`).
"Randomize Character" is the pure `lib/randomCharacterAppearance.ts`
(injectable RNG) drawing from `lib/character-appearance-options.ts`, which
the tabs also read, so a random character is always one the controls could
build. `CharacterEditorMode.ts`: `online` (`/game/character-editor`, edits
the selected character via `updateCharacterAppearance`, "Save and play") vs
`offline` (`/offline-character-appearance-editor`, no auth or server, starts
from the default, exports JSON only). The "Held item" selector previews any
item in hand (a bow's string and nocked arrow follow the "Drawing a Bow" /
"Loosing an Arrow" clips through `preview-bow-draw.ts`). The preview camera is aimed at the middle of the torso, not at
the origin under the character's feet: `character-preview-framing.ts` measures
the torso midpoint off `PlayerModelShape` and scales it by the height scale, so
the orbit pivot (and the viewport centre) follows the height slider while the
camera itself stays where the player orbited it.

Characters themselves (create/select/delete, ownership,
`playerJoin` sending only `character_id`) are handled by the characters page
(`app/(authenticated)/game/(dashboard)/characters/`: `CharacterSelect` lists
them with headshots, `CreateCharacterForm` makes one from the editor's saved
draft, `DeleteCharacterButton` confirms a deletion), the first-join welcome
flow (`app/(authenticated)/game/welcome/`, see `worlds-and-admin`'s lobby
section) and the server's `characters/` store. The lobby only shows the
selected character (`lobby/SelectedCharacterCard.tsx`) with the way into the
game.

## Adding an animation clip

Author `clips/<name>.ts` targeting `CharacterBodyPartEnum` groups, register
it in `CharacterAnimationClipLoaders.ts`, and (for movement) extend
`getDesiredMovementAnimation.ts`; a one-shot combat clip also needs a
`useLocalPlayerCombatStore` action and, for first person, an arc in
`firstPersonHeldItemPose.ts`. Set `upperBody: true` for a clip that should
let the legs keep walking (it must key only upper-body parts —
`upperBodyClipTouchesOnlyUpperBody` checks). Position tracks are in
classic-rig units. The bow clips (see `archery`) were posed
numerically against the classic rig's joints so the bow hand, string hand
and eye line up.
