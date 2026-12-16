---
name: character-and-camera
description: Lorahworld's character presentation and camera — the character rig and appearance schema, the rig styles (classic, petite; chibi and plush retired) and the body measurements derived from the rig, height and body type, the cute look (big round heads, chubby cheeks, big sparkly eyes, rosy blush, small ears — round, pointed or elf —, chubby limbs, mitten hands with a thumb, bean shoes), hair built from tapering locks over a shadowed under-layer (partings, whorls, long curtains, tails as bundles of locks, per-vertex shading), the sculpted head and its tunable face (chin, cheekbones, eye distance, blush, freckles, nose, mouth and smile, brows, eyes seated in sockets under arched upper lids, lash lines, eyeliner and lashes), the lofted torso, trousers and lathe-turned limbs, dressing the rig from equipment (trousers of a fit and length, shorts, skirts swung by the legs — tiered ones too —, dresses with puff or no sleeves, necklines and sashes, fabric prints, tucking hair under hats, and fitting headbands, bows, ribbons and crowns over the hair), hand-authored keyframe animation clips and the movement/one-shot animation controller, the melee strikes' own clips (the sword's and the battleaxe's, posed with the wrist and checked on a rig mirror for clearance), crouching, remote player rendering, the first-person and third-person aiming cameras and camera settings, the first-person held-item view model and handedness, character headshots, and the character editor (online/offline modes, randomize, JSON import/export). Use when the user mentions the camera clipping into walls or ceilings, camera collision, the character model, making avatars cuter, rig, rig styles or proportions, body parts, the head, head size or depth, face, chin, nose, mouth, smile, cheekbones, blush or rosy cheeks, freckles, eyebrows or eye distance, eye sparkle or catchlights, eyelids, eyelashes or eyeliner, the Lorah or Alex presets, hair looking fake, solid or like a helmet, hair locks, partings or fringes, ears, elf ears, shoes, boots, hands, thumbs, tunics, robes, sleeves, cuirasses, pauldrons, greaves, helmets, the neck, torso, trousers, shorts, skirts, tutus, dresses, gowns, puff sleeves, necklines, sashes, prints on clothes, headbands, bows, crowns or tiaras on the hair, or limbs, hair poking through hats, appearance, height or body type, cast height or eye height, animations or clips, crouching, the camera, first/third person, over-the-shoulder, the crosshair aim ray, the view model, headshots, or the character editor.
---

# Character model, animation & camera

All client paths are under `apps/lorahworld-client/src/`; shared appearance
code is in `packages/lorahworld-common/src/player/`.

## Appearance & rig

| File | Role |
| --- | --- |
| `player/player-appearance-definition.ts`, `character-schema.ts`, `character-name-schema.ts` | Appearance schema (versioned via `CurrentCharacterAppearanceConfigVersion.ts`), the character (unique id + unique name + appearance). |
| `player/DefaultCharacterAppearance.ts` | **The default look: Lorah** (a freckled girl on the petite build with lashed blue eyes and long side-swept golden hair) — what a new character starts from, what the editor resets to and the client's "Lorah" preset, and the fallback for any field a saved appearance lacks (face numbers fall back to their ranges' defaults, a missing rig style to classic). Many server and common tests spawn players with it, so a test that depends on a classic-sized body says `rigStyle: "classic"` itself. |
| `player/character-height.ts` | `CHARACTER_HEIGHT_SCALE` bounds and `getCharacterHeightScale` — height is **never read raw**. |
| `player/valid-body-types.ts`, `valid-hair-styles.ts`, `valid-eye-styles.ts` | Option lists. |
| `player/face-features.ts` | **The tunable face**: `validMouthStyles` / `validNoseStyles` / `validChinStyles` / `validEarStyles` (ids persisted in saved characters — never rename one), the numeric settings' bounds and defaults (`CHEEKBONES_RANGE` 0–1, default a soft 0.15; `BLUSH_RANGE` 0–1, default 0.5; `FRECKLES_RANGE` 0–1, default 0 (none); `EYE_SPACING_RANGE` 0.85–1.15, `SMILE_RANGE` −1–1, `NOSE_SIZE_RANGE` 0.6–1.4), and `resolveFaceFeatures(appearance)` — every setting filled in (absent = default, out of range = clamped), which is all the client reads. The appearance schema carries them as optional `cheekbones`, `blush`, `freckles`, `eyeSpacing`, `mouthStyle`, `smile`, `noseStyle`, `noseSize`, `chinStyle`, `earStyle` (`round` by default, `pointed`, `elf`); the goblin and evil wizard set `blush: 0`, the goblin has elf ears and the evil wizard pointed ones. `face-features.test.ts` pins the defaults, clamping and schema. |
| `player/rig/` | **Rig styles**: `RigStyleId.ts` (`classic`, `petite`; `DEFAULT_RIG_STYLE_ID` = classic; `RETIRED_RIG_STYLE_IDS` + `migrateRigStyleId` for styles that were removed — `plush` and `chibi` → `petite`), `RigProportions.ts` (every number of the rig: joint lengths, per-body-type shoulder placement, the rig-level head scale, radius and depth, the neck radius, the torso's silhouette `profile` per body type — hips, waist, chest, depth, bust, shoulder width and squareness, seat, waistband and crotch —, arm/leg radii and the per-body-type `deltoid`, shoe size), one `styles/<id>.ts` per style, `registry.ts` (`RIG_STYLES`, `resolveRigStyleId(appearance)`, `resolveRigProportions`). A character's `rigStyle` appearance field picks theirs (absent/unknown = classic, retired = its replacement). The registry test pins joint order, that each build's chin clears the base of its neck, that every build stands under three blocks at its default height, that every build's face is well over a third of its height and its head shallower than it is wide, that the petite build has a bigger head and narrower shoulders than the classic, that every male build is a broad, square-shouldered V with defined deltoids and every female build keeps a waist and sloping shoulders, that the classic keeps the shoulders, arms and eye line the bow clips were solved against, and that a saved retired id still parses. |
| `player/PlayerModelShape.ts`, `create-player-model-shape.ts` | Joint layout from a `RigProportions` (`{ bodyType, rigStyle }` or explicit `proportions`); `createPlayerModelShape(appearance)` resolves both off an appearance. `{ bodyType: "female" }` narrows the shoulder joints. Joint heights never depend on body type, so body type never affects physics or combat. Landmarks beyond the joints: `torsoCenter`, `chest`, `eyes`, `top`, and `rig` (the proportions, which the client's meshes read). |
| `player/character-metrics.ts` | **Every body-anchored measurement, derived from the rig** (× the height scale): `getSpellCastHeight` (chest), `getCharacterEyeHeight`, `getCharacterCrouchEyeDrop`, `getCharacterStandingHeight` (head top), `getCharacterCrouchingHeight` (head top in the crouch pose), `getPlayerCollisionBody` (the movement collision box: as tall as the standing height, the crouching height while crouched, `PLAYER_COLLISION_RADIUS` wide — see `movement-physics`), `getPlayerBodyHeight` (neck; the portal samples), `getPlayerHitboxCenterHeight` / `getPlayerHitboxRadius` (a sphere from the ankles to the neck), `getThrownItemReleaseHeight`, `getDeathDropReleaseHeight`. `Combat/character-metrics.ts` re-exports the combat slice. There are no hand-typed height constants left: retune a rig style and everything follows. |
| `player/crouch-pose.ts` | The crouch's shared angles (`CROUCH_THIGH_ROTATION_RADIANS`, `CROUCH_KNEE_BEND_RADIANS`, `CROUCH_TORSO_LEAN_RADIANS`) and `getBentLegAnkleRise` / `getCrouchHipDrop` / `getCrouchEyeDrop`, which the crouch clips and the first-person camera both derive from. |
| `game/character/CharacterModel/` | The rig: `CharacterModel.tsx` (renders inside one uniformly height-scaled group holding the `body` group — torso and legs, at rest but for a strike that spins the character round or lifts them off their feet — and provides the per-appearance shape — `new PlayerModelShape({ bodyType, rigStyle })` — through `BaseCharacterModelJointsContext`; resolves the face with `resolveFaceFeatures`; takes an `equipment` loadout and paints the body parts from it, see "Dressing the rig" below), `Torso.tsx` / `Arm.tsx` / `Leg.tsx` / `Shoe.tsx` (the body, see "Body" below; colours are nullable — null paints skin, a bare foot is the shoe shape in skin, smaller and without the sole), `Head.tsx` (the neck, then the sculpted head — see "The face" below — scaled by the rig's head scale × the appearance's `headScale`, with `Face.tsx` (brows, mouth, blush, freckles), `ears/Ears.tsx` (see "Ears" below), `Eyes.tsx`, `Glasses.tsx`, `Hair.tsx`, the worn head item's model, plus an `accessory` slot in head space and a `headMaterialRef` on the head mesh — surfaced as `CharacterModel`'s `headAccessory` / `headMaterialRef`, used by mobs that wear the rig such as the goblin's horns and damage flash; see `combat-and-mobs`), `CharacterBodyPartEnum.ts` (named rig groups clips target — among them `body` and the wrists `handLeft` / `handRight`, the hands pivoting at the end of the forearms with the held item inside the right one), `character-rig-name.ts` + `measureCharacterModelTop.ts` (measured rig top for the overhead health bar). |
| `game/character/CharacterModel/face/` | The sculpted head and face (see "The face" below). |
| `game/character/CharacterModel/body/` | `torso-profile.ts` + `torso-geometry.ts` (the lofted torso), `limb-geometry.ts` (lathe-turned limb segments), `shoe-geometry.ts` (the round bean shoe). |
| `game/character/CharacterModel/hair-under-hat.ts` | `HeadCovering` (the inside of a hat's crown), `tuckPointUnderHat`, `isInsideCrown`, `getHairGeometry(style, covering)` (each style tucked under each hat, built once and shared). |
| `game/character/CharacterModel/eye-style-registry.ts`, `eye-layout.ts`, `glasses-geometry.ts` | Eye styles as data (see below) and the glasses fitted around them. |
| `game/character/CharacterModel/hair-style-registry.ts` (barrel over `hair-styles/`), `hair-geometry.ts` (barrel over `hair-geometry/`) | Hair styles as data (see below) and the shell/skirt/strand builders they are made of. |
| `game/equipment/` (client) | `legwear-styles.ts` (`LEGWEAR_STYLES`: how every legs wearable is cut — see "Dressing the rig"), `wearable-models.ts` (`HEAD_WEARABLE_MODELS`: the model, head-space `top_y` and `covering` of every head-worn item — `wearables/WizardHatModel.tsx` + `wizard-hat-geometry.ts` (brim, straight crown, a tip bent back off its top), `StrawHatModel.tsx` + `straw-hat-geometry.ts`), `rig-headroom.ts` (`getDressedRigHealthBarHeight(appearance, loadout, extraHeadSpaceTop?)`: the arithmetic health-bar anchor over a hat or horns, used by the mobs). See `inventory-and-items` for the equipment system itself. |

**Everything body-anchored is derived from the rig**, never a constant: a
rest-pose landmark of `createPlayerModelShape(appearance)` (the rig style
and body type) times the appearance's height scale. That covers the spell
cast height and hitbox, the block-placement crush check, the first-person
eye level and crouch drop, the third-person aim ray, the block-targeting
ray, headshot and editor framing, and the overhead health bar fallbacks.
The uniform parent scale is what keeps hand-authored clips honest (their
position tracks scale with the limbs) and scales held items with the hand;
the crouch clips' position tracks are additionally *built per rig style*
(below), because the petite build's shorter leg squats less far than a classic one.

### The cute look

Every character is drawn **cute** — Animal Crossing, Pokémon and Ghibli are
the references: a big round head, a round chubby-cheeked face with big
sparkly eyes set low and wide, a tiny nose and a small mouth, rosy blush,
a short soft body, chubby limbs, big round mitten hands with a thumb, small
round ears and round bean
shoes. None of it is a separate mode: it is the rig proportions below, the
face's data (soft chins, full cheeks, small noses, the eye layout) and the
body's shapes. Keep new content in that spirit: round rather than angular,
features small and low on the face, **soft** rather than sharp — Laura
found the hair, faces and bodies "chopped" (harsh, lumpy) before the hair
became chunky clumps with rounded ends, noses were pressed back into the
face, lashes got rounded ends and the limbs stopped showing a ring at
every joint (see each section). Menace is the mobs' business, through
their appearances (the goblin's and evil wizard's sculpted cheekbones,
big pointed or roman noses, no blush): those extremes stay in the schema's
ranges, but the editor's sliders stop short of them
(`PLAYER_CHEEKBONES_MAX` 0.5, `PLAYER_NOSE_SIZE_MAX` 1.1 in
`lib/character-appearance-options.ts`), so a player's face — and every
randomized one, rolled on those sliders — stays soft while a villain's
can still look mean.

### Rig styles

Every build is big-headed: the face (chin to crown) is well over a third
of the standing height (head scales classic 0.92, petite 1.0; face shares
about 0.39 and 0.43), the room made by a shorter torso and legs. The whole
head space is drawn shallower front to back than it is wide (the rig's
head `depth`, 0.86 — `Head` scales its z by it, so the face, hair and hats
squash together), because a round head ran long from the face to the back
of the skull. The head stands on a short **neck**: its joint sits just over
the chin's depth above the top of the torso (classic 0.504, petite 0.522),
so the chin clears the shoulders and the head sits close on them, and the
shoulders slope softly up to it (a generous
`shoulderDistanceBelowTorsoTop`: classic 0.268, petite 0.248). Standing
heights stay under three blocks at the default height (classic 2.81,
petite 2.75). The classic and petite builds keep the
shoulders, arms and eye-above-shoulder height (0.79) the bow clips were
solved against — when retuning a build, move the head, torso and legs, not
the arms (the registry test pins the classic's). Resizing a head is done
round its eyes: keep the eye-above-shoulder height and the chin's
clearance, and take up the difference in the shoulder slope and the
torso's length (how the heads were made smaller twice, about 7% and then
6%, after the cute rework). The builds (`petite`: slimmer, narrower
shoulders, a bigger head than the classic's) are proportions data, not
separate rigs: the same joints, meshes, clips, hair and eye styles, laid
out from their `RigProportions`. The rig's head scale multiplies the whole
head space, so hair and hats grow with a bigger head. A player picks
theirs on the editor's Body tab ("Build"); `randomCharacterAppearance`
rolls one and the "Lorah" preset is a `petite` female. Mobs keep the rig style of their common appearance.
**Adding a style:** add the id to `rigStyleIds`, a `styles/<id>.ts`, key it
into `RIG_STYLES`; the registry test, the editor buttons and the clip builds
pick it up. Ids are persisted in saved characters, so never rename one;
**removing** one means moving its id to `RETIRED_RIG_STYLE_IDS` with the
style its characters are redrawn on (the schema accepts it and rewrites it,
so those saved characters still load — `plush`, whose head was far too big,
and then `chibi`, a big-headed, stubby-limbed build, went this way, both to
`petite`).

### Body (`Torso.tsx`, `Leg.tsx`, `Arm.tsx`, `body/`)

The torso is **one lofted body**, not stacked cylinders:
`body/torso-profile.ts` lays out cross sections (`createTorsoRings`) from
the crotch to the neck off the rig's `torso.profile` for the body type —
the crotch and seat tucked in *between* the thighs (inside their outer
edges, so the trousers never round out under them like a nappy), the hips
flaring over the thigh tops (always at least `hipJointX + thigh radius`
wide), the waist pinching in, the chest (and, with a `bust`, the bust
standing forward), the shoulders sloping in to the neck — and
`torso-geometry.ts` lofts a nearly round (barely squared) ellipse section
through them, smoothly interpolated (`torsoRingAt`), for a soft, rounded
body — the profiles are deep front to back, with little waist and only a
small bust. **Body types** differ in the profile: the `male` builds are a
broad V — no waist pinched in (`waist ≥ hips`), a chest well over the
hips, the torso reaching right out to the shoulder joints
(`shoulderWidth` 1) and keeping its width up toward the neck
(`shoulderSquareness` ~0.9), a flatter seat (`seat`), and a long shirt
over short hips — the waistband low (`waistband` 0.16 of the torso above
the hip joints) and the crotch high (`crotch` 0.5 of the thighs' radius
below them), so the legs read long and the torso human — with big shoulder
caps and a `deltoid` swelling the top of the upper arm (broad and low —
`DELTOID_SPREAD` — so it reads as a round shoulder, not a lump); the `female`
builds pinch at the waist, slope at the shoulders (`shoulderWidth` 0.92,
`shoulderSquareness` 0.78), carry a small bust and no deltoid, with the
waistband at 0.3 and the crotch at 0.8. (After the cute rework the boys
read too feminine — sloping shoulders over hips the chubby thighs push
wide, on a tall block of hips under a short shirt — which is what these
fields fix. Joint heights never differ between body types, so the torso
is lengthened by where its sections are drawn, not by moving joints.) `Torso` draws
three sections of the same body:
the **trousers** from the crotch to the waistband, a **belt** a shade darker
than the trousers (only when trousers are worn), and the **shirt** from
just below the belt (its hem hangs over it) to the neck. `bodyScale`
widens it without changing its height. The limbs are turned on a lathe
(`limb-geometry.ts`, `createLimbGeometry` from the near joint toward the
far one; the rig draws them with `createRoundedLimbGeometry`, each end
rounded off into a shallow dome `ROUNDED_LIMB_END_DEPTH` of its radius past
the joint instead of closed by a flat disc — a flat end's rim shaded as a
hard ring round every knee, elbow and sleeve —, so neighbouring segments
blend into one soft limb and a bent joint stays filled; the joint balls
are drawn with 24 segments): the thigh full at the hip, a calf swelling below the knee (a
trouser leg instead hangs straight from the knee and flares at the cuff),
the upper arm easing from the shoulder (swollen just below it by the
rig's `deltoid`, `upperArmRadius`), the forearm full below the elbow
— all chubby and only gently tapered; a worn shirt's sleeve ends in a
slim, soft cuff roll (`SLEEVE_CUFF_TUBE`; a long sleeve runs to a cuff at
the wrist, `WRIST_CUFF_TUBE`), and the hands are
big soft mittens (`body/hand-geometry.ts`, `getHandGeometry(radius,
side)`: a palm `handSphereRadius` round, flatter from the palm to the back,
with a stubby thumb on the front turned in toward the body — centred on
the wrist joint like the old ball, so a held item still sits in the grip;
`hand-geometry.test.ts`). The
body test pins the hips covering the thighs, the seat tucking between them,
the female waist and bust, the male V (shoulders past the hips, straight
sides, a flat seat, squarer shoulders), the deltoid's swell, and
outward-facing surfaces. **Shoes**
(`Shoe.tsx`, `body/shoe-geometry.ts`) are round, chunky beans: a ball
stretched over the rig's `shoeLength` × `shoeWidth` footprint, its
underside pressed flat into a sole, the toe longer and lower than the heel,
reaching a little above the ankle, over a darker sole; the foot group still
pivots halfway up the shoe (the crouch clips tilt it). A bare foot is the
same bean in skin, smaller and without the sole. `shoe-geometry.test.ts`
pins the footprint, the flat sole and the lack of corners.

### Dressing the rig

`CharacterModel` takes an `equipment` loadout (`EquipmentLoadout` from
`@lorahworld/common/Equipment`: per slot the worn item type and its dye):
`resolveOutfitColors` turns the torso / legs / feet pieces into the
shirt, pants and shoe paint (null = bare skin; no shoes at all), the
torso, legs and feet pieces are cut to their styles (below:
`resolveWornTorso`, `resolveWornLegwear`, `resolveWornFootwear`), and the
head piece's model from `HEAD_WEARABLE_MODELS` is hung in head space beside
any `headAccessory`.

**Legwear is cut to a style.** `LEGWEAR_STYLES`
(`game/equipment/legwear-styles.ts`, one entry per legs wearable — the
registry test fails without one; unlisted items fall back to the cloth
pants' `DEFAULT_LEGWEAR_STYLE`) says how each legs piece is drawn, and
`resolveWornLegwear` turns the worn piece into either trousers for the
legs or a skirt for the torso. A **hem** is measured down the leg — 0–1
along the thigh, 1–2 along the shin (`getHemDepthBelowHips`) — so it falls
at the same place on every build. **Trousers** (`{ fit, hem }`) paint the
hips, belt and legs: each leg segment is a `LegSegment.tsx` — the trouser
leg in its fit where the hem covers all of it, the bare limb where it
covers none, and the bare limb under a cuffed shell where the hem falls
partway (`body/trouser-leg.ts`: `trouserLegCover`, `trouserLegRadius`,
`createTrouserCuffGeometry`). Every fit fills the thigh the same; below the
knee `straight` (the cloth pants) hangs as a tube, `fitted` (leather) hugs
the calf down to the ankle, `flared` bells out at the cuff (never reaching
the other leg); `cloth_shorts` end at 0.62, baring the knees and shins. A
**skirt** (`{ hem, flare, ripples?, hemTrim? }`) leaves the legs bare and
hangs `Skirt.tsx` in the animated torso group: `body/skirt-profile.ts`
builds its shape off the wearer's own torso rings — from the waistband
(under the belt, over the shirt's hem) down over the body, never tucking in
below the widest of the hips, clear of the thighs (also on a slim
`bodyScale`), widening by its A-line `flare` with a soft start —, with
pleats (a triangle wave) or folds (a sine) deepening toward the hem;
`body/skirt-geometry.ts` lofts it as closed cloth (an inside facing the
legs, a lip round the hem, the outside — solid from below without a
double-sided material, so it compiles no new shader program) with the seam
down the back; `body/skirt-parts.ts` puts it together per rig (plus the
long skirt's darker hem trim). **The skirt swings with the legs**:
`skirt-rig.ts` finds the rig's named leg groups from the skirt's place in
the torso and reads their swing relative to the torso's lean, and
`body/skirt-pose.ts` rotates every vertex about the hip joints' axis by the
legs' swing at its depth — the front with the leg furthest forward, the
back with the leg furthest back, each side with its own leg, blended round
the skirt and eased in below the hips; below the knee it follows the chord
to the bent shin (`legChordAngle`), so a long skirt follows a shin kicked
back — so a stride stretches the cloth between the legs and a crouch lifts
it into a lap instead of the legs poking through. The pose is skipped while
the legs have not moved (an idle skirt is left alone). `skirt.test.ts` pins
the waistband fit, the rest clearance on every build and body size, the
inside/outside facing, and (in each leg's own frame) the legs staying
inside every skirt through a stride, a sprint and a tuck.

**Torso pieces are cut to a style too.** `TORSO_WEAR_STYLES`
(`game/equipment/torso-wear-styles.ts`, one entry per torso wearable; the
registry test fails without one) says how each is drawn beyond painting
the shirt: `sleeves` (`short` — the cuff above the elbow — or `long`, the
forearm in the sleeve's colour to a cuff at the wrist; `Arm`'s
`longSleeves`, and the first-person forearm follows); a `hem` — a
`SkirtStyle` the piece falls to past the belt, hung and swung exactly like
a skirt (`Skirt` in the piece's colour, `outset` just outside a skirt worn
under it): the leather tunic to the top of the thigh, the cloth tunic to
mid-thigh, the wizard's robe nearly to the ground with a darker hem trim;
and `plate` — `Cuirass.tsx`, a breastplate and backplate lofted over the
wearer's own torso rings a little outside the shirt, from over the belt to
below the neck, with darker rolled rims, and with `pauldrons`
(`Pauldron.tsx`, a dome over each shoulder ball leaning out over the arm,
in the arm's animated group). Plate is polished metal (`PLATE_METALNESS`,
`PLATE_ROUGHNESS`, rims `PLATE_TRIM_SHADE` darker). **Footwear**:
`FOOTWEAR_STYLES` (`footwear-styles.ts`) gives a boot a `shaft` up the shin
(`BootShaft.tsx` in the lower leg's group: a tube from the ankle over the
bare calf or the trouser leg tucked into it, flaring at its cuff) and
`metal` (iron boots, the shoe too). **Greaves** are a legwear style:
fitted trousers with `plated` — the legs drawn in metal, a bigger domed
knee cop. **More hats**: the knit cap (`wearables/KnitCapModel.tsx` +
`knit-cap-geometry.ts`: a snug wool dome over a folded cuff just above the
brows, a pom-pom) and the iron helmet (`IronHelmetModel.tsx` +
`iron-helmet-geometry.ts`: a plate dome to a riveted brow band, four ribs
to a knob, a nose guard), each with its `covering`.

**Nothing pokes through a hat.** Every head wearable's entry has a
`covering` (`HeadCovering` in `hair-under-hat.ts`): the underside of its
brim, the top of its crown and the crown's inside radius up its axis (and
its lean, for a hat drawn tilted). Under a hat, `Hair` draws the style's
geometry *tucked*: every vertex above the brim is drawn in toward the
hat's axis until it is inside the crown and pressed down under its top —
an afro or a mohawk flattens under the hat, and hair below the brim hangs
as before. The tucked geometry is built once per style × hat and shared
(`getHairGeometry`). The head itself never needs tucking: its cranium is
the head-space sphere every hat is fitted to, and above
`HEAD_FEATURES_TOP_Y` nothing about the face changes it. `hair-under-hat.test.ts`
pins both for every hair style, every hat and every chin, with the
cheekbones, nose and eyes at their largest. **A new hat or helmet** must
declare its `covering` (the registry type requires it). Omitted, the rig wears the starter outfit dyed the
appearance's *default* `shirtColor` / `pantsColor` / `shoeColor` — those
appearance fields never paint the rig directly any more. `PlayerRenderer`
and `MultiPlayerRenderer` pass the live equipment from
`game/stores/useEquipmentStore.ts`; the mobs pass their type's loadout; the
editor passes its try-on; headshots and the wiki fall back to the starter
outfit. The first-person sleeve (`FirstPersonHeldItem.tsx`) is the worn
torso piece's colour too.

**Dresses and the girly cuts.** A torso style's `sleeves` are `none` (a
sundress: the shoulder ball and arm bare), `short`, `puff` or `long`: a
puff (`body/puff-sleeve-geometry.ts`, in the upper arm's frame inside `Arm`)
is a gathered balloon domed over the shoulder ball and tied off above the
elbow by a band, loose enough to clear the arm anywhere above it (pinned
by `body/dress-cut.test.ts`). A `neckline` (`scoop`, `square`,
`sweetheart` with a `depth` at the front; `body/neckline.ts`:
`necklineDepthAt` — half as deep at the back, nothing over the shoulders,
where the bodice runs on up as straps) cuts the bodice's top along a curve
(`createTorsoSectionGeometry`'s `topAt`) over a bare skin chest
(`Torso`'s décolletage). A `sash` (`Sash.tsx`) is a satin band round the
waistband over the dress's skirt, tied at the back in the shared bow
(`equipment/wearables/bow/`: `getBowGeometry` — two pinched, creased loops,
a knot and notched tails, one shape per size, shared with the hair bows).
`dress: true` hides the belt of what is worn on the legs under it. A
`SkirtStyle` (a skirt's or a dress's hem) may have `tiers`
(`body/skirt-tiers.ts`: `createSkirtTiers` — a shell per tier, each
widening by `ruffle` over the next, which starts tucked just inside it; the
tutu, the ruffle skirt, the party dress, the ball gown): `createSkirtParts`
returns its `cloth` as one part per tier (all swung alike) and a `reach(y)`
— how far the cloth stands out of the profile. A hem worn over a skirt hangs
out over the skirt's own reach (`coverSkirtProfile`, the `under` argument;
a dress over a tutu stands out like a petticoat) and starts a little above
the waistband so the skirt never peeks out at the seam. `skirt.test.ts`
runs every skirt *and every torso hem* through the leg-clearance poses.

**Prints** (`equipment/fabric/`). A printed piece (`IWearablePattern`) is
drawn with `FabricMaterial` — its plain colour, or a tiling texture of its
print that already holds its colour (a separate shader program, so it is
keyed on being printed rather than toggling the map): `fabric-pattern-tiles.ts`
renders each print as a pure 16×16 tile of texel roles (cloth, motif, detail,
seed, half-tone) in the piece's colours (two motifs a tile, half-dropped;
`fabricIconRole` is the same print at icon scale), `fabric-texture.ts` caches
one texture per print and colours. The garments carry texture coordinates
in tiles (`fabric-uv.ts`, `FABRIC_TILE_SPAN` rig units a tile): the torso
loft and the skirt shells by arc length round each ring from the front
(their seams down the back) and height (a skirt's by its length down the
front, so a print keeps its size as an A-line or a tutu widens), the arm's
lathes and shoulder ball rescaled to a whole number of tiles round, the
bows across their face. The first-person forearm wears a long sleeve's print.

**Pieces worn on the hair** (`equipment/wearables/hair-accessories/`):
the headband, the hair bow and polka-dot bow, the hair ribbon, the flower
crown, the tiara and the princess crown take the head slot with `covering:
null` — they press nothing down; `WearableModelProps` carries the wearer's
`hairStyle` and each is fitted over it. `hair-fit.ts` bins every vertex of a
hair style's geometry by direction from the head's centre (the furthest
hair each way, never less than the head's 0.7) — `hairReachToward(map,
direction, spread)`, `fitRadiiOverHair` (a run of directions seated on the
hair, evened out by a running max then mean), `hairHeightAt`;
`accessory-seats.ts` lays out bands over the head (`fitHeadArc`: an arc
through the ears leaned back or forward — the headband a little forward of
the crown so ponytails and buns stay behind it, the tiara further forward),
rings round it (`fitHeadRing`, the flower crown's vine, lower over the brow)
and pieces at a point (`seatOnHair`, facing out, top up); a crown rests level
on the highest of the hair round its front and sides (`crownSeatHeight`; a
bun stands up through its back) and never into a bald scalp.
`accessory-placements.ts` says where each sits (the hair bow where a
ponytail is tied, the ribbon's bow high over the left ear) — pure, shared by
the models and `hair-accessories.test.ts`, which pins on every hair style
that each piece is outside the head, out of the face, clear of every ear
style, not floating over the hair and under its declared `top_y`
(`HAIR_ACCESSORY_TOP_Y`). Every fit is built once per hair style and
shared; the held model fits a bald head.

### The face (`face/`)

The head is **sculpted per face** rather than a sphere. `head-field.ts`
builds a signed distance field in head space, layer by layer, each layer
seated on the surface beneath it: the **skull** (the 0.7 cranium sphere the
hair and hats are fitted to, its lower half narrowed into a jaw and cut
underneath by a softly rounded jaw line rising from the chin to the neck)
plus the chin style's own shapes (`chin-styles.ts`: `round`, `pointed` — a
heart-shaped face —, `square`, `cleft` — a dimple down the chin —,
`strong`; jaw taper, curve and depth and the blobs added or carved, as
data). Every chin is soft: the jaw only starts narrowing low, under the
cheeks (`JAW_TAPER_START_Y`), so the face stays round and wide down to a
short chin. Then the **cheeks** (`cheek-features.ts`: cheekbones, the full,
chubby lower cheeks of a soft face and the hollows under high cheekbones,
all dialled by `cheekbones`); the swell of the mouth; the **nose**
(`nose-styles.ts` + `nose-field.ts`: blobs — a bridge sunk into the face
so it barely shows, tip, nostrils, a Roman hump — standing out of the
face, scaled by `noseSize`, blended in so it grows out of the face with no
seam: `button`, `pointed`, `broad`, `upturned`, `roman`, `dot`; every one a
small nub low on the face, level with the bottoms of the eyes —
`NOSE_ANCHOR_Y`; how far it stands out of the face follows
`noseDepthScale(noseSize)`: pressed back to `NOSE_SOFT_DEPTH` of its
sculpted depth up to `NOSE_SOFT_SIZE` (a soft, flat nub — every player's
nose, the slider stopping at 1.1), easing up to the full depth only at
`NOSE_FULL_DEPTH_SIZE`, where the goblin's and evil wizard's noses are
drawn); then the **eye sockets**. The primitives and smooth blends are `sdf.ts`; `head-features.ts`
holds the feature list (`withFeatures` flattens the layers into one loop,
and every feature has a bounding sphere so far-off samples skip it).
`head-geometry.ts` meshes it: a latitude/longitude grid packed tightly over
the face (`createWarpedAngles`), each vertex where its ray leaves the field
(`head-surface.ts`: march, then false position; the grid's seam runs down
the back), normals from the field's gradient, the crown above
`HEAD_FEATURES_TOP_Y` taken straight off the sphere, each ray marched
against only the features that can reach it — a head builds in a few
milliseconds.

`face-layout.ts` (`createFaceLayout`) places everything else on that head:
the eyes (below), the **brows** — short, thin, soft arcs well up over them
(`BROW_*`, drawn in the hair colour, darker — fair hair gets light brown
brows — `face-colors.ts`),
and the mouth's centre, small and close under the nose (`MOUTH_Y`).
The **mouth** styles (`mouth-styles.ts`, built from `mouth-parts.ts`:
`lips` — a closed mouth and the swell of the lower lip —, `grin` — open,
top teeth showing —, `open`, `smirk`, `cat` (":3"), `cheeky` — a grin with
the tongue out) are drawn flat in mouth space, every one bent by `smile`
(−1 frown to 1 broad smile), then wrapped onto the face
(`conform-to-face.ts`); lips take a rose tint of the skin. Tubes (brows,
lips) are `tube-geometry.ts`. The **blush** (`blush-geometry.ts`) is a
soft oval on each cheek, under and outside the eye (`getBlushCenter`, off
the layout's `eyeReach`), wrapped onto the face and lifted just off it,
its white RGBA vertex colour fading from a solid middle to nothing at the
edge (`blushFalloff`); `Face.tsx` draws it in `FaceColors.blush` (the skin
flushed rosy pink) as a transparent, polygon-offset layer whose opacity is
the appearance's `blush` — so the strength is not part of the face's
shape or its cache key, and a `blush` of 0 draws nothing. **Freckles**
(`freckle-geometry.ts`) work the same way: a fixed, hand-placed scatter of
small spots (`FRECKLE_SPOTS`, two loose rows across each cheek just under
the eye, mirrored) floated just over the blush (`FRECKLE_LIFT`), drawn in
`FaceColors.freckle` (the skin a warm brown deeper) at the appearance's
`freckles` as opacity — 0, the default, draws nothing.
`face-model.ts` bundles a face's head, brows, mouth, blush and freckle
geometry with its layout; `use-face-model.ts` shares one model
between every mounted rig with the same face (keyed by `faceModelKey`,
reference counted, disposed when the last lets go), so a camp of goblins
sculpts one head. `Face.tsx` draws the brows, mouth, blush and freckles
(the blush at the body type's strength, see below). The face tests pin
the cranium staying the hair's sphere round the sides, back and crown,
`HEAD_FEATURES_TOP_Y` being honest, outward faces, the chin styles being
visibly different, the cheekbones and noses standing out as dialled, the
brows over the eyes, every mouth style lifting its corners with the smile,
the blush sitting on both cheeks, clear of the eyes, fading at its edge,
and the freckles under the eyes, over the blush, mirrored.

**Adding a chin, nose or mouth style:** add the id to the list in common's
`face-features.ts` (rebuild it), add its entry to `CHIN_STYLE_REGISTRY` /
`NOSE_STYLE_REGISTRY` / `MOUTH_STYLE_REGISTRY` (a `Record` over the ids, so
it is a type error until you do) and run the face tests; the editor's
Features tab and "Randomize Character" walk the registries and the id lists.

### Ears (`ears/`)

The head has **ears**, a face feature like the nose: `ear-styles.ts`'s
`EAR_STYLE_REGISTRY` (a `Record<EarStyle, …>` over common's
`validEarStyles` — `round`, `pointed` (a little point at the top), `elf`
(long, swept back to a fine point)) each a `tip` (how far the top is drawn
up, back and out) whose geometry `ear-geometry.ts` builds once and shares:
a flattened oval — thin through, taller than wide — set on the side of the
head at `EAR_CENTER` (a little behind the middle and low, level with the
nose: the baby-faced proportion of the rest of the face), turned forward
(`EAR_TURN`) so its front edge meets the head and its back rim stands off
it, its top leaning back and out, with a smaller, darker inner bowl
(`FaceColors.earBowl`) proud of its outer face. Authored for the right ear;
`Ears` mirrors it. `Head` leaves the ears out under a hair style that
`coversEars`; elsewhere short hair hangs over their tops. `CharacterModel`
memoizes the resolved face on a list of appearance fields — a new face
field must be added to it, or the rig keeps the old face. The editor's
Features tab offers the styles ("Ears"), Randomize rolls one and the
presets carry one. `ear-styles.test.ts` pins that every style is rooted in
the head and stands off it, the pointed and elf tips reaching higher (the
elf's swept back), clear of the eyes, below the brim of every hat, and
which hair styles cover the ears.

### Eyes and glasses

Eyes are big (`EYE_RADIUS` 0.175), set wide (`EYE_SOCKET_X` 0.28) and low
(`EYE_SOCKET_Y` 0.02, about the middle of the face, leaving a big round
forehead — the baby-faced proportion; the rig's `eyeHeightAboveCenter`
matches it for the camera). They are seated by the face layout: each
socket sits `EYE_SOCKET_X × eyeSpacing` from the centre line (never so
close that an eye reaches the bridge of the nose) at `EYE_SOCKET_Y`, a socket is carved into the head
round it, and the eye is **flattened front to back** (`EYE_DEPTH_SCALE`),
set back into the socket so its front stands just `EYE_PROUD` out of the
face at any size, and turned to follow the face's curve. (A round eye used
to sit at a fixed depth and bulge a whole radius out of the head.)
`eye-layout.ts` keeps the nominal socket and the unit eye's numbers. Every
style in `eye-style-registry.ts` is authored in *unit eye space* — an eye of size 1 centred on its socket whose eyeball reaches
`EYE_FRONT_Z` — as memoized, shared geometry: an eyeball, an optional
`iris` (`{ getGeometry, z }`), a pupil placed at the style's `pupilZ`
(black), an optional skin-coloured upper lid (`getLidGeometry`) with a
dark lash line along its edge (`getLinerGeometry`), and an `extent` (how
far the eyeball reaches from the socket). A style **with an iris** is drawn as
a white eyeball (the sclera, `SCLERA_COLOR` in `Eyes.tsx`), the iris in the
appearance's eye colour, the black pupil on top, and the sparkle: the
catchlights — a girl's eyes get `EYE_HIGHLIGHTS`, a big white glint on the
pupil's upper edge and a small one low on the other side; a boy's one
smaller glint (`face/body-type-face-style.ts`, which also draws a boy's
blush at a little over half strength) — (`getEyeHighlightGeometry` /
`getEyeHighlightPosition`, the same offsets on both eyes), so pupils read
as pupils rather than beads on a coloured ball; `round`, `oval`, `sleepy`,
`lashes` and `square` have one. The round eyes' iris and pupil are caps of
concentric shells just outside the eyeball (`createEyeCapGeometry`) rather
than spheres sunk into it — a flattened eye's intersecting spheres met at a
shallow, speckled seam — and the iris fills most of the eye (only a rim of
white shows) with the pupil filling half the iris; the oval's caps are
squashed with its eyeball. A style **without** paints the whole eyeball in the
eye colour: `cat` (the goblin's yellow slit eye), `star` and `heart`. The
registry test pins that an iris style's layers each show in front of the
one beneath, that each disc is smaller than the last, and which styles
have an iris.

**Eyelids** (`eye-lid-geometry.ts`, tested by `eye-lid-geometry.test.ts`):
every iris style but the blocky `square` has a skin-coloured **upper lid**
over the top of the eye (`createUpperLidGeometry`) — a cap of a shell
(`EYE_LID_RADIUS`) just outside the eyeball, iris, pupil and catchlights,
so it hides the top of them without cutting into them. Its cut leans back
steeply from the horizontal (`LID_TILT`), so from the front its edge
curves round like the top of the eye itself — crossing the middle of the
eye at the style's edge height and falling away to the corners — which
reads as a drawn upper lid rather than a flat line. Open eyes (`round`,
`oval`, `lashes`) put the edge at `OPEN_LID_EDGE_Y` (0.7 of the way up the
eye: a crescent just catching the top of the iris, the main catchlight
below it). Keep it high and round: a lower or flatter lid made everyone
look drowsy ("stoned", in Laura's words); `sleepy` droops
it past the middle; the oval squashes it with its eyeball. Along the edge
runs a **lash line** in a soft near-black (`LINER_COLOR` in `Eyes.tsx`,
`createLashLineGeometry`): a band on a shell just outside the lid,
covering its edge, tapering in at the inner corner and fuller outward —
`THIN_LASH_LINE` on the plain eyes, and on the **`lashes`** style the bold
`BOLD_LASH_LINE` with two lashes flicking up and out from the outer
corner — soft brush strokes (`lashRadius`: easing in from the root, then
rounded off over their last stretch), never thorns. The lash line is authored for the eye on the +x side; `Eyes` draws
it mirrored (`scale.x = -1`) on the other eye so both flick outward. The
`cat`, `star` and `heart` eyes have no lid.
`Eyes.tsx` places, turns and scales that whole space by the layout's
`EyePlacement` (the appearance's `eyeSize`, flattened in depth), so the
pupil stays on the surface of a big eye instead of sinking inside it (the
old fixed-size pupil did). `EYE_STYLE_REGISTRY` is a `Record<EyeType, …>`,
so a new id in common's `valid-eye-styles.ts` is a client type error until
it has a definition; the registry test then pins that the pupil pokes out
past the eyeball (and past the iris, where there is one), that the eyeball
reaches the shared front plane, and that `extent` is honest. Styles: `round`, `oval`, `star`, `heart` (flat extruded
outlines), `cat` (slit pupil), `square` (blocky), `sleepy` (drooping lid),
`lashes` (lined, with lashes).

`hasGlasses` draws `Glasses.tsx`: `getGlassesLayout` hangs the lens rings
on the face layout's eye sockets, sizes them from the style's
`extent × eyeSize` (never so big they cross the centre line —
`LENS_BRIDGE_GAP`) and floats the lens plane just in front of the eyes'
front (`eyeFrontZ`); the frame (rings, bridge, temples back to the sides of the head)
and the tinted lens discs are merged geometries built per character and
disposed on change. The editor's glasses toggle is in the "Extra" tab.

**Adding an eye style:** add the id to `valid-eye-styles.ts` (common; rebuild
it), add an `EyeStyleDefinition` to `EYE_STYLE_REGISTRY`, run the registry
test. The editor's style buttons and "Randomize Character" walk
`validEyeTypes`, so nothing else changes.

### Hair

Hair is authored in *head space* (the cranium is a sphere of radius 0.7 at
the origin, +z is the face — the sculpted head never grows past it where
hair lies) and rendered by `Hair.tsx` as **one mesh per
character** from `HAIR_STYLE_REGISTRY` — a `Record<HairStyle, …>` keyed by
common's `valid-hair-styles.ts`, so a new id is a client type error until it
has a definition. Each `HairStyleDefinition` has an `id`, the editor's button
`label`, a one-line `description`, `coversEars` (hair that hangs over the
ears — the long cuts, the bob, the afro, the curls, the dreads — so `Head`
leaves the ears out) and a memoized `getGeometry` returning one merged
`BufferGeometry` (or null for `bald`) shared by everyone wearing the style
(`dispose={null}`).

**Hair is locks, not shells.** Most styles used to be a smooth cap shell
and, for long hair, a solid skirt hung from its edge — two helmet-like
meshes with a ridge where they met (Laura found the default look's hair
"creepy"). They are now built from **locks**: flattened, tapering ribbons
(`hair-geometry/ribbon.ts`, `createHairRibbonGeometry` — wide across the
flow, thin through it, edges bent in toward the head so neighbours lie on
each other like shingles) that run unbroken from a **parting** over the
scalp to the hairline and, for long hair, on down to their ends, over a
shadowed **under-layer** so no scalp shows between them. Keep it that way:
a new style is locks over an under-layer, not a shell.

**Shading.** Every style's geometry carries a grey per-vertex `color`
(`hair-geometry/shade.ts`) that `Hair.tsx`'s one material
(`vertexColors`, a little gloss — `HAIR_ROUGHNESS`) multiplies the hair
colour by, so every style compiles one shader program: locks are darker
at the roots and on their undersides and a touch lighter at the tips
(`lockShadeAlong`), each lock a little lighter or darker than the next
(`lockNoise`, deterministic so a style stays one shared geometry); the
under-layer is `UNDERLAYER_SHADE`, ties `TIE_SHADE`, a faded cut's clipped
sides `CLIPPED_SHADE`. Keep the contrast gentle (the roots at 0.86, the
undersides at 0.84, the under-layer at 0.7): deep grooves between the
locks read as cuts, not hair. Parts with no shading of their own (clumps, spikes,
a bun's coil) take the full shade (`mergeHairParts` / `memoizeGeometry`
fill it in).

`hair-style-registry.ts` is only a barrel over `hair-styles/`: the
`HairStyleDefinition` type and `memoizeGeometry`, `shared.ts` (the cap and
flat shell radii, the hairlines — natural, sideburn, combed-back sideburn,
gathered —, `COMBED_BACK`, `buildCurlClumps`), `faded-cut.ts`, **one module
per style** (`short.ts`, `buzz.ts`, … `bald.ts`) and `registry.ts`, which
keys them into the record. Likewise `hair-geometry.ts` is a barrel over
`hair-geometry/` — the toolkit every style is built from:

- **`createHairLockCapGeometry`** (`lock-cap.ts`) — the workhorse: layers
  (`layers`, default 2, the outer one offset half a lock) of `locks` locks
  round the head — thinned to `LOCK_CHUNKINESS` of that count and
  thickened by `LOCK_CHUNK_THICKNESS`, each lock widening to fill the gap
  (up to `MAX_LOCK_WIDTH`; narrower, `MAX_HANGING_LOCK_WIDTH`, down a
  curtain, so locks falling beside the face never spill toward the eyes),
  so hair is a few soft, chunky clumps (the Animal Crossing / Pokémon
  look) rather than fine strands — each `thickness` thick and `overlap` × its share of the
  way round wide, lying under a `ShellRadius` (the hair's outside, what a
  shell's radius was) to a `Hairline`, over `lock-underlayer.ts`'s
  shadowed shell (stopped short of the hairline so the scalp shows between
  the tips). Options: a `parting`; a `curtain` (long hair: the locks
  ending further than `fromFace` from the face keep falling to `bottomY` /
  `bottomRadius`, with a `bulge` over the neck and a `curl` of the ends —
  with a shadowed skirt under them, the corner where a lock leaves the
  scalp smoothed, each lock a little longer or shorter and drifting a
  little to one side as it falls); `drawnBack` (hair pulled back: the
  locks grow from the hairline and run *to* the parting, tapering into it
  — a ponytail's or bun's tie, or `COMBED_BACK` — so the face is framed by
  roots, not tips); a `seed`. Lock roots grow out of the scalp, tips taper
  only by half and end in a rounded dome (the ribbon's `TIP_DOME_RINGS` /
  `TIP_DOME_LENGTH`, taking the place of the lock's last stretch so a lock
  ends exactly where its path does — a fringe still clears the eyes); where
  the radius comes close to the head (a fade) the locks thin to stubble and
  darken (`lockThicknessAt`). ~6–13k vertices a style — keep new styles in
  that range (`RADIAL` 8 sides a lock, rings every `SAMPLE_SPACING` /
  `CURTAIN_SAMPLE_SPACING`).
- **`HairParting`** (`parting.ts`) — where locks grow from: a line over the
  top from `front` to `back` (`[theta, phi]`), the hair falling away on
  both sides (`CENTRE_PARTING`; the side parting `SIDE_SWEPT_PARTING` in
  `swept.ts`, high on the right), or a whorl (`hairWhorl`, `CROWN_WHORL`).
  A lock ending at azimuth `phi` grows from `partingFraction` of the way
  along it; `sweepLeft` / `sweepRight` above 1 crowd the front locks'
  roots toward the parting's front so a fringe sweeps across the forehead.
  A whorl outside the hairline works (`lockStart` clips each lock to where
  it crosses into the hair) but must sit above the point opposite the
  forehead, or the front locks' shortest way runs under the chin.
- `lock-path.ts` — `lockPoint(path, phi, s)`: `s` 0→1 over the scalp,
  1→2 down a curtain.
- **`createHairTailBundleGeometry`** (`tail-bundle.ts`) — a tail (ponytail,
  pigtail, the half-up's) as `strands` locks wound gently round a shadowed
  core along a spline, each ending in its own rounded end; the tail never
  thins below `TAIL_END_FULLNESS` of its fullest, so it stays a soft,
  chunky bunch rather than drawing out to a needle.
- `createHairShellGeometry` — a solid cap (outer face, buried inner face,
  walled edge) with a `Hairline` (`createSymmetricHairline` /
  `createAsymmetricHairline` from degree keyframes; `NATURAL_HAIRLINE`) and a
  `ShellRadius` (`constantRadius`, `domedRadius`, `fadedRadius`, or any
  `(theta, phi) => r`); now for stubble (the buzz cut, clipped sides) and
  the under-layers. `createHairSkirtGeometry` hangs a slab from a hairline
  (the curtain's under-layer).
- `createHairSpikeGeometry`, `createHairStrandGeometry`,
  `createHairClumpGeometry`, `createHairTailGeometry` (beads along
  `sampleHairCurve`), `createHairLockGeometry` (one smooth tapered tube,
  parallel transport) and `forEachRingDirection` — spikes (lathe-turned
  clumps whose tips are rounded off, `SPIKE_TIP_SHARE` of the base
  across, never thorns), dreadlocks, curls, the framing locks, the bun's
  coil.

Styles: `short` (default; locks from the crown whorl), `buzz` (stubble
shell), the faded cuts `fade`, `combover` (parted on the left, combed
across), `slicked` and `quiff` (combed back) — each `createFadedCutGeometry`
(`faded-cut.ts`): a darker clipped shell thinning to `STUBBLE_RADIUS` from
`FADE_START`, under locks on top that end a little below the fade's start
—, `undercut` (a clipped shell under a centre-parted lock top), `swept`
(side-parted fringe), `spiky`, `curly`, `afro`, `dreads`, `mohawk` (still
spikes, clumps and strands), `bob` (a lock curtain to the chin), `long`
(centre parting, `LONG_CURTAIN`), `long_swept` (Lorah's: the side parting
and fringe of `swept` set a little higher so the brows show, over the long
curtain), `half_up` (curtain bangs parted in the middle over the long
curtain, a little tail bundle tied high at the back), `ponytail` and
`high_ponytail` (drawn back into the tie, a tail bundle; the high one with a
smooth lock slipping from each temple), `pigtails` (centre parting, two
bundles), `bun` (drawn back into a coil of twisted hair over a shadowed
core, with a tie), `bald`. The registry test pins that every schema id has
geometry, that it sits on the head (not floating above or sunk inside it)
and that no *visible* vertex enters the eye zone in front of the face — a
fringe may come close to the eyes but never cover them (a lock's width
spills past its hairline where it runs across the head, so a combed-back
cut's temples sit a little higher — `COMBED_BACK_SIDEBURN_HAIRLINE`). Ids
are persisted in saved characters, so never rename or remove one.

**Looking at hair.** Hair needs looking at from every side, close up: the
face from the front and three-quarters, the parting from above, the back
and the ends. The quickest way is a scratch page rendering `CharacterModel`
with a camera you can place, driven by Playwright (keep it out of git —
`.git/info/exclude`) — and keep temporary test files out of `src/`, whose
deletion breaks the dev server's Tailwind scan until `.next` is cleared.

**Adding a hair style:** add the id to `valid-hair-styles.ts` (common; rebuild
it), add `hair-styles/<id>.ts` exporting a `HairStyleDefinition` built from
the toolkit (locks over an under-layer; `coversEars` if it hangs over the
ears), key it into `hair-styles/registry.ts` and re-export it from the
barrel, run the registry and ear tests. The editor's hair buttons read
`HAIR_STYLES` (labels + descriptions) and "Randomize Character" walks
`validHairTypes`.

## Animations (`game/character/CharacterAnimations/`)

Clips are keyframe configs in `clips/` (`idle`, `walking`, `running`,
`sprinting`, `jumping`, `crouching`, `crouch_walking`, the swimmer's
`treading_water`, `swimming` and `swimming_fast` in `clips/swimming/` (see
"Swimming" below), one-shot `attacking`, `casting`, the upper-body
`bow_drawing` / `bow_release` and the angler's `fishing_cast` /
`fishing_reel` (`clips/fishing/`), and the melee strikes' own one-shots in
`clips/strikes/` — see "Strike clips" below),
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

`getDesiredMovementAnimation.ts` picks the clip from velocity + crouch +
swimming (swimming → treading water afloat, the breaststroke moving — the
front crawl sprinting —, never a jump; airborne → jumping; crouching →
crouching / crouch_walking; a moving
sprinter → sprinting; else idle / walking / running by horizontal speed with
walk↔run hysteresis — normal movement at `WALK_SPEED` is the `running` jog,
the walk covers setting off, coasting to a stop, slow stats and wandering
mobs) and
`game/hooks/useCharacterAnimationsController.ts` crossfades every frame
(locally predicted velocity for the controlled player). The controller only
needs an `ICharacterMovementSnapshot` (velocity, optional crouch) behind its
`movementRef`, so a mob wearing the rig animates through the same hook
(`game/world/mobs/MobRigAnimator.tsx`).
Emote clips (`clips/emotes/`, one per emote of `@lorahworld/common/Emotes`;
see the `social` skill) ride the same one-shot slot for *every* rig with a
uid — remote players included, which play no combat one-shots — read each
frame from the emote store by `game/emotes/active-emote.ts`; a combat
action wins over an emote and one begun after it breaks it off, and a
whole-body emote ends when the character moves off. One-shot combat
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
sets `carriesHeldItem: false` — jumping, attacking, casting and the
strike clips do, so they play from the plain rest pose. For a long item the
carrying arm also gives up most of the clip's own swing (the grip's
`arm_swing_damping`, read off the posed arm after the mixer — which runs at
`CHARACTER_TRANSFORM_FRAME_PRIORITY` for it; see `inventory-and-items`,
"Holding a long item steady"), so a jog never swings a sword back through
the shoulder. `useCharacterAnimations` reports the blend's
carry share as `heldItemCarryWeight` right after the mixer update; pass it
to `CharacterModel` (`heldItemCarryWeightRef`) wherever a rig is animated,
as `PlayerRenderer` and the editor preview do.

**Movement feel** comes from
`packages/lorahworld-common/src/physics/PlayerMovementTuning.ts`: normal
movement `WALK_SPEED` (6.5 units/s, a jog sized for this rig — its eyes sit
at about 2.2 against a Minecraft player's 1.62, so Minecraft's 4.3 reads as a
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
(`hud/stamina-bar.ts`) — through a store subscription writing its fill to
the DOM when the rounded reading changes, since a sprint changes it on
every broadcast (see `client-performance`). Crouch
clips drop the torso *and* both legs (siblings in the rig) by what the bent
legs give back; `clips/crouch-pose.test.ts` re-derives the ankle height from
the model's joints.

### Swimming (`clips/swimming/`)

A swimmer floats with the waterline at its neck (the physics' float line,
`SWIM_FLOAT_SUBMERSION` of its height — see `movement-physics`), and
`playerMoved.swimming` (remote players) or the prediction's
`isPlayerSwimming` (the local player, `useLocalPlayerSwimStore`, written by
`useMovementControls`) says so. `treading_water` stays upright there, legs
pedalling and hands sculling. The strokes lie the whole `body` group
forward about the ground point under the hips — `swimBodyPlacement(shape,
lean)` in `swim-poses.ts` lifts it so the eyes sit `SWIM_EYE_CLEARANCE`
over that rig's own waterline and slides it back so the chest stays over
the physics position, so the clips are factories of the rig's shape like
the crouch's: `swimming` (a breaststroke, head up, `BREASTSTROKE_LEAN`,
drawn for the swimming speed) and `swimming_fast` (a front crawl, flatter,
`CRAWL_LEAN`, the sprint-swim speed). All three key every part they move
and play with no carry pose. `clips/swimming/swim-clips.test.ts` checks
the eyes stay over and the hips under the water on every rig.

### Strike clips (`clips/strikes/`)

Every sword and battleaxe strike has a clip of its own (which strike plays
which, and its sound: `game/combat/strike-animations.ts`, see
`combat-and-mobs`): `sword_slash` (upper body: a cut from high beside the
head down across to the low left), `sword_thrust` (a lunge, the body
dropping into it, the point driven ahead), `sword_crushing_blow` (raised
beside the head, then a two-handed chop with the body folding),
`sword_whirlwind` (one full turn of the `body` group, a quarter turn per
key so the slerp never cuts across, the blade out), `axe_cleave` (upper
body: a heavier diagonal chop), `axe_reaping_sweep` (feet wide, a flat
sweep round the front), `axe_sunder` (hauled up, then driven into the
ground in a deep stance) and `axe_earthshaker` (a crouch, a leap of the
`body`, a two-handed slam into the ground). Registered through
`strike-clip-loaders.ts`. They have no carry pose (`carriesHeldItem:
false`) and end in the weapon's carry pose (`WEAPON_CARRY_POSE`, the hand
turned back by the same raise), so the carry eases back in seamlessly.

The rig has big heads and short arms — a hand can never get above the
face in front of it — so the heavy blows raise the weapon one-handed
*beside* the head and the left hand closes on the haft or hilt at the
strike, in front of the chest. Without a wrist a held item sits about
140° from the forearm (the carry pose's hand group makes up the rest), so
a strike angles the weapon with `handRight` keys. Every keyframe keys
every part it moves anywhere in the clip (a sparse track holds its first
value from the start), legs bent to make up any `body` drop so the feet
stay planted.

**Checking a pose without a browser.** `game/character/pose/` mirrors the
rig's joint hierarchy in bare three.js (`rig-skeleton.ts`: the named
groups laid out from a `PlayerModelShape`, the weapon arm's carry groups,
the held item's tilted frame), which an `AnimationMixer` binds to like the
real rig (`pose-clip.ts`: sample a clip at any time, lay the carry pose
over it, read a held item's silhouette back in rig space);
`rig-clearance.ts` gives the bearer's body as volumes — the cranium's
ellipsoid, the lofted torso's own rings, shoulder balls, limb capsules —
and `findBodyIntrusion` says how deep a set of points reaches in.
`strike-animations.test.ts` and `game/items/carried-item-clearance.test.ts`
are built on it; use it for any clip that swings something past the body.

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
lerp — and no lag — is needed on top. The one exception is a step: the
physics snaps a walking body up (or down) onto a stair's tread or a ledge in
a single fixed step, so `game/hooks/step-smoothing.ts`
(`advanceStepSmoothing`, pure and tested) eases the drawn height instead —
while the body stands on the ground this frame and the last (the
prediction's vertical velocity is 0), any sudden change in height becomes an
offset the model starts from, shrunk away quickly (`STEP_SMOOTHING_SECONDS`
0.05) and never slower than `STEP_SMOOTHING_MIN_SPEED` (6 units/s, above
any slope's rise, so walking over terrain is drawn exactly). Jumps, falls,
landings and anything over a block (teleports) are drawn as they are. Only
the model moves — the camera rides it, so the view climbs a flight
smoothly in either view mode — never the prediction or collision. Remote
players need none of this: their lerp already smooths a step. The input
loop itself is a `useFrame`
at `INPUT_FRAME_PRIORITY` (`game/frameLoopPriorities.ts`), ahead of the
character transforms and the camera. Each remote player has a
`BillboardHealthBar` fed by `playerStateUpdated` (per-player `max_health`),
and fades in on mount / dissolves while dead / materializes on respawn via
`game/hooks/useCharacterOpacityFade.ts` (see `combat-and-mobs`, "Player
death").
What they hold comes from `playerHeldItemUpdated`
(`stores/usePlayerHeldItemsStore.ts`, see `inventory-and-items`, "Other
players' hands") and rides in their rig's hand like the local player's.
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
pitch per view mode; `game/controls/usePointerLockMouseLook.ts`, and on a
touch screen `game/controls/useTouchLook.ts` — a finger dragged across the
canvas, at `TOUCH_LOOK_SENSITIVITY`; see the `mobile-touch-controls`
skill). Both modes
are *aiming* views: the crosshair is at screen centre and left click fires
along yaw/pitch, so screen centre must be what the player aims at. Mouse
look is frozen while the controlled player is dead (`isPlayerDead` from
`game/hooks/usePlayerAlive.ts`, health ≤ 0 until the respawn restores it);
the pointer lock is kept so looking resumes on respawn without a re-click.
Closing a menu dialog with its key, a Close button or a click outside it,
or ending an NPC conversation on a clicked reply, takes the lock back
(`game/controls/game-canvas-pointer-lock.ts`'s `requestGamePointerLock`,
called from inside that key's or click's handler); Escape leaves the mouse
free. The browser grants the lock only on a user gesture — a click or a key
press within the last few seconds, never Escape — and Chromium does so even
after the page released the lock itself with `exitPointerLock()`, and in
fullscreen; anything that takes the lock without one is refused.
Anything shown only while the game owns the aim (the crosshair, the hints,
the block preview) gates on `game/controls/aim-engaged.ts` — the pointer
lock *or* the touch controls — not on the lock alone.

- `first_person`: camera at the character's eyes (the rig's `eyes` landmark, sinking by the derived crouch eye drop while crouching), model hidden.
- `third_person`: a follow-behind / over-the-shoulder aiming camera. Distance, height and *signed* shoulder offset (positive = right shoulder) are player settings (game menu "Camera Settings", bounded by `THIRD_PERSON_*_RANGE`, persisted in `game/stores/useCameraSettingsStore.ts`). It looks *down the character's aim ray* — starting at the metrics' `aimHeight` = `getSpellCastHeight(appearance)` (the rig's chest), so it is exactly the line a projectile flies — converging on `THIRD_PERSON_AIM_CONVERGENCE_DISTANCE`, and is held at least `THIRD_PERSON_MIN_CAMERA_HEIGHT` above the feet so aiming up never buries it. Defaults: centred, nine back, five up. Tests pin that ±1.25 shoulder offset clears the widest build.

**Camera collision** (`lib/CameraRaycast.ts`, `lib/CameraCollision.ts`,
`lib/CameraClearance.ts`; the world lookup is
`game/world/camera-collision-world.ts`: solid blocks from the block store
and the terrain from the shared `game/world/terrain/terrain-only-sampler.ts`).
Nothing would otherwise stop the camera hanging inside a wall or the rock
(a dungeon's halls are narrow, its walls up to six high), so every frame
the placement is pulled in clear of the world: both views hang off a boom
from the middle of the head at eye level (`getCameraBoomAnchor`, sinking
with the crouch — a point the collision body keeps clear). The
first-person boom is the step to just in front of the face
(`FIRST_PERSON_CAMERA_COLLISION_MARGIN`), and its look target moves with
it. The third-person boom has an elbow (`clearCameraPlacement`): up from
the eyes to a pivot `boomPivotRise` over them (a metric of
`getCharacterCameraMetrics`, 0.5 × the height scale; a low ceiling lowers
it and the boom with it), then back to the placed camera. Each leg is
traced as a bundle of five rays (`THIRD_PERSON_CAMERA_PROBE_RADIUS`) —
a voxel walk for the solid blocks and a march for the terrain on every
ray (`CameraRaycast.ts`; the terrain on all five, so a narrow terrain step
like a castle's moat bank is seen at a grazing angle too) — and the camera stops
`THIRD_PERSON_CAMERA_COLLISION_MARGIN` in front of the first hit, so a
wall behind the character draws it in and down toward the pivot: it looks
out over their head, the character low in the frame and clear of the
crosshair. The look target stays the aim point, so aiming is unchanged.
The camera snaps in at once and eases back out
(`easeCameraBoomFraction`, `CAMERA_BOOM_EASE_OUT_SECONDS`, never past this
frame's clearance), and within `THIRD_PERSON_HIDE_CHARACTER_DISTANCE` of
the head the character's model is hidden as in first person.
`aimed-block-target.ts` clears its camera the same way (without the
easing), so the block the crosshair marks stays the one under it.
`CameraClearance.test.ts` sweeps every floor tile of every dungeon in
eight directions, four pitches and three shoulder offsets — the castle's
with its real wall heights, its sunken moat and its drawbridge (the
layout's features) — and checks the camera — and its near plane — never
ends up inside a wall, the terrain or the rock.

The field of view is `BASE_FIELD_OF_VIEW_DEGREES` (50) and opens up to
`SPRINT_FIELD_OF_VIEW_MULTIPLIER` wider as the controlled player goes past
their normal top speed toward a full sprint (`lib/CameraFieldOfView.ts`,
applied by `game/hooks/useSprintFieldOfView.ts` from the predicted velocity,
eased so it never snaps). It is keyed to speed rather than the Shift key, so
a sprinter held still by a wall keeps the normal view. Drawing a bow narrows
it again as the string comes back (`bowDrawFieldOfView`,
`BOW_DRAW_FIELD_OF_VIEW_MULTIPLIER`), a gentle aim zoom.

Movement input is camera-relative (`updatePlayerPosition` rotates it by the
camera yaw — plus the touch stick's own heading offset when it steers, see
`game/controls/movement-intent.ts`); `useCharacterRotationController` still faces the model toward
its velocity, not the camera — except while a bow is up in the aim, when
it faces the camera yaw and the legs strafe under the upper-body clip.
Standing still, a character acting out an emote faces the emote's
`facing_yaw` (sent with it, on every client — see the `social` skill);
otherwise the local player turns to the camera yaw and another player
keeps their last heading. The rules are the pure `pickCharacterFacing`
(`game/character/character-facing.ts`). `game/controls/useKeyboardInput.ts` lets go
of every held key when the window loses focus or the tab is hidden, so a
key released elsewhere (alt-tabbing mid-sprint) never stays held. View mode toggling: `useCameraViewModeStore.ts`
+ `controls/useCameraViewKeyBindings.ts`.

## Arriving in a world (`game/world-arrival/`)

Every time a game view opens on a world — the first join, a world swap or
portal (they remount the view), a deleted world's rejoin — the player
arrives in it rather than cutting to it:

- **The clock** (`arrival-timeline.ts`, pure): one arrival clock, started
  as the loading screen *begins* to fade off the drawn world (the
  `worldView` loading flag), and a curve per effect read off it —
  `resolveArrivalLook(seconds, reduced_motion)` → `camera` (0..1, unshaped),
  `mist` (1..0), `iris` (0..1), `hud`, `done` (`ARRIVAL_SECONDS`, 2.6 s).
  A fresh key press (not a held key repeating — walking on through a
  portal), a pointer press or a hit taken **rushes** it: the clock runs
  `ARRIVAL_RUSH_RATE` (5×) faster from then on. Mouse look never rushes; the
  swoop lands on wherever the player aims. With `prefers-reduced-motion` the
  camera never moves and only the fades run.
- **The store** (`game/stores/useWorldArrivalStore.ts`): `pending` (the view
  mounted under the loading screen — everything held at its start), `arriving`,
  `settled` (the default: no arrival applied). `getWorldArrivalLook()` is the
  per-frame read (a store read and arithmetic, no React). `pin(seconds)` holds
  it at a moment for screenshots (the debug handle's `pinWorldArrival`).
- **The director** (`WorldArrivalDirector.tsx`, mounted by `game.tsx`):
  `prepare`s on mount (holds the soundscape silent and makes the audio
  graph, `prepareGameAudio`, while the loading screen still covers it), `begin`s on
  `worldView` (the `world_arrival` chime with `playSoundEffectNow`, the
  soundscape swelling up — see `client-audio`), then follows the clock on the
  animation frame to reveal the HUD and settle, with the rush listeners.
- **The swoop** (`arrival-camera.ts`, pure, tested): `placeArrivalCamera`
  blends from a high shot (`ARRIVAL_CAMERA_START_DISTANCE` 16 behind,
  `ARRIVAL_CAMERA_START_RISE` 10 over the eyes, swung
  `ARRIVAL_CAMERA_ORBIT_RADIANS` round) into the player's own placement as
  offsets from the boom anchor — the height coming down a little ahead of
  the approach, the swing unwinding — watching the character from a little
  over their head (`watchDirection`, raised `ARRIVAL_CAMERA_LOOK_LIFT_RADIANS`
  so they sit low in the frame with the land and the horizon above them)
  and handing over to the aim as it lands, so `progress` 1 is exactly the
  placement the player would have had. `game/camera.tsx` places it between
  `calculateCameraPosition` and `clearCameraPlacement`, so the swoop is
  collision-cleared like any frame: `arrivalCameraClearance` clears it as the
  third-person boom whichever view it lands in (into first person the
  elbow's rise shrinks away, so landing is seamless). **Into first person**
  the swoop is shaped differently (its `mode` input): the view looks along
  the player's aim all the way down rather than watching the character, and
  the height comes down *late* (`FIRST_PERSON_DESCENT`), so the camera comes
  in over the head — kept below the view — and drops into the eyes last;
  coming in level, the back of the head filled the frame. The character
  stays drawn until the camera reaches the head
  (`THIRD_PERSON_HIDE_CHARACTER_DISTANCE`) and the held view model waits
  `ARRIVAL_VIEW_MODEL_DROP` below the frame, rising in as it lands
  (`arrivalViewModelRise`).
- **The mist** (`arrival-mist.ts`): `applyArrivalMist` draws the fog in to
  `ARRIVAL_MIST_FOG_NEAR`/`FAR` (4 / 34) round the camera and washes the sky
  (`haze`), applied by `WorldAtmosphere` after the frame is resolved; it
  only ever draws the fog in (a cavern or the water keep theirs) and hides
  the edge of the streamed world still filling in.
- **The iris** (`arrival-iris.ts`, `hud/ArrivalIris.tsx`): a radial gradient
  in the theme's night blue with a faint gold rim, opening from
  `ARRIVAL_IRIS_CLOSED_PERCENT` of the way to a corner past the corners, then
  fading; painted on the animation frame straight onto the element — a DOM
  overlay, no post-processing pass.
- **The HUD** (`hud/ArrivalHudReveal.tsx`) is held back until
  `ARRIVAL_HUD_REVEAL_SECONDS` (1.9 s) and fades in over
  `ARRIVAL_HUD_FADE_MS`; while hidden or fading it lets every click through
  to the canvas, then becomes `display: contents`, so the HUD lays out and
  takes input exactly as before.
- **Keep its frames free.** The swoop plays in the very frames the
  loading screen lifts, so whatever runs once "when the world is shown"
  lands in it as a hitch: no component above the game or in the scene
  follows the loading flags (`worldView` flips as the arrival begins), and
  one-time setup is done under the loading screen — see
  `client-performance`, "Arriving in a world".

## First-person view model (`game/items/FirstPersonHeldItem.tsx`)

The equipped item plus a fist and forearm (appearance skin/shirt colours) is
mounted as a child of the camera while first person is active. Which corner
it sits in is the "Primary Hand" setting (`lib/Handedness.ts`,
`game/stores/useHandednessStore.ts`) — presentation only, never sent to the
server, and not applied to the third-person rig (its clips are authored for
the right arm). All motion is the pure `game/items/firstPersonHeldItemPose.ts`
(unit tested): mirrored rest pose, walk bob paced by predicted speed,
swing/cast arcs shaped by `sin(progress·π)` replaying the same
`useLocalPlayerCombatStore` one-shot as the third-person rig — each sword
and battleaxe strike its own keyframed arc (`firstPersonStrikeArcs.ts`:
a slash, a thrust at the crosshair, a raised chop, the whirlwind's blade
sweeping away and back round, the axe's cleave, sweep and slam), picked by
the clip (`getFirstPersonActionKind`) — and the equip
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

3D preview + customization tabs (`editor-tabs/`: Face — skin, head size,
eyes, hair —, **Features** — `features.tsx`: chin, cheekbones, eye
distance and blush, nose and nose size, mouth and smile, its style buttons walking
the face registries and its sliders `CHEEKBONES_SLIDER` etc. from
`character-appearance-options.ts`, and a Freckles slider beside Blush —, Body, Outfit, Extra), with the
"Presets" row below and, last, the "Character Data" section
(`character-appearance-json-row.tsx`: appearance JSON + export/import
validated by the shared schema, `lib/parseCharacterAppearanceJson.ts`) in a
`Collapsible` that starts closed — its JSON is only built while it is open.
Presets (`character-appearance-presets-row.tsx`) are the *complete*
appearances in `lib/character-appearance-presets.ts` ("Alex", a comb over;
"Lorah", drawn after a reference picture of an Animal Crossing–style girl:
a petite girl with big lashed blue eyes, freckles, full blush, a little pointed
nose, a smile and long golden hair swept to one side, in a periwinkle
top); each
card draws a `CharacterHeadshot` of the preset and "Use preset"
(`hooks/useApplyCharacterAppearancePreset.ts`) replaces every current editor
setting with it (the face settings included). The test pins that each preset is a full appearance built
only from the editor's own swatches and slider ranges. The
preview card's header is kept to its title and action buttons (randomize,
reset, "Save and play") so the viewport gets the height: everything that only
configures the preview sits in the toolbar under the viewport
(`character-preview-toolbar.tsx`, the UI kit's `Toolbar`) — the animation clip
select (plus a replay button for one-shot clips), the "Held item" select, and
the grid and auto-rotate `ToolbarToggle`s. Its controls show icons and values,
not written labels: each is labelled by `PreviewToolbarTooltip` (which opens on
focus only for keyboard focus, so a select's label does not pop up after a
mouse pick) plus an `aria-label`, and the select triggers carry
`data-toolbar-item` to join the toolbar's arrow-key focus.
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
from the default — Lorah —, exports JSON only). The "Held item" selector previews any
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
let the legs keep walking (it must key only upper-body parts — not the
legs, the torso's position or the whole `body` —
`upperBodyClipTouchesOnlyUpperBody` checks). Position tracks are in
classic-rig units. The bow clips (see `archery`) were posed
numerically against the classic rig's joints so the bow hand, string hand
and eye line up.
