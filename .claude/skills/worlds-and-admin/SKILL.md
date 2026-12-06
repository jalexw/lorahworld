---
name: worlds-and-admin
description: Lorahworld's multi-world and admin features — per-world clocks and the daylight cycle, per-world atmosphere types (the overworld's sky dome with its sun (and the sun's lens flare), moon and stars, view-distance fog and dawn mist, its always-fair twin for the tutorial vale, vs. the dark cavern), live weather (clear / partly cloudy / cloudy / fog / rain / thunderstorm, with cloud cover, wind and lightning), the client's shared per-frame atmosphere state (`atmosphereFrame`), the admins table and admin store, admin chat commands (/time, /weather, /mobs, /ondeath, /dungeonportals, /building, /rift, /heal, /item, /xp, /loadout, /god, /gamemode, /world, /worlds, /announce, /perf) and their acknowledged socket commands, server announcements ([SERVER] chat messages), the player chat commands (/suicide, /exit alias /disconnect, /clear), chat command aliases and the /help table, the admin worlds overview page, creating worlds from its dialog (any terrain generator, test world copies included), world deletion and default-world regeneration, world swapping via pending destinations, PORTAL block teleports, and the per-world dungeon rift setting (/dungeonportals, /rift — dungeons themselves are the `dungeons` skill), and player game modes (the `GameModes` registry: survival, spectator — no-clip flight, unseen by other players, ignored by mobs, no hitbox, touching nothing — and the admin-only map editor, whose tools are the `map-editor` skill). Use when the user mentions worlds, world ids, creating a world, the world clock or time of day, day/night, the atmosphere, sky, sky dome, horizon, sunset glow, fog, mist, the sun, a lens flare, the moon or its phases, stars, the night sky, weather, rain, storms, lightning, wind, clouds, snow, the ground's haze, a cavern or dungeon world, admins or admin commands, game modes, spectator mode, spectating, flying or no-clip for admins, invisibility, the worlds page, deleting a world, swapping worlds, portals, or the chat command handlers.
---

# Worlds, time & admin

## World time

`packages/lorahworld-common/src/WorldTime.ts` turns "real time since the
world's epoch" into a daylight cycle phase (0 sunrise, 0.25 noon, 0.5 sunset,
0.75 midnight), broadcast every tick in `timeSync` and rendered by the
client's `game/world/atmosphere/WorldAtmosphere.tsx` (see "Atmosphere &
weather" below). The server's `game-tick.ts` also stamps that phase onto
the game state each tick (`state.daylight_cycle`, via the builder's
`setDaylightCycle`) before simulating, and `Atmosphere/world-light.ts`
(`getWorldLightLevel` / `isWorldDark`) folds it with the atmosphere (a
cavern is always dark) and the weather's light multiplier into one light
level — what the mob spawner reads to put monsters out in the dark and
animals by day (see `combat-and-mobs`). A state with no phase counts as
night. `WorldDefinition.ts` is the world row shape (id, name,
terrain generator, `time_epoch_ms`, override fields, `mob_spawning`,
`mob_despawning`, `inventory_on_death`, `ground_friction`, `air_friction`,
`atmosphere`, `dungeon_portals`, `building`, `pvp`).
`mob_spawning` (`standard` | `peaceful` | `no-mobs`: every mob, only the
passive animals, or none at all — `MOB_SPAWNING_TEMPERAMENTS` in
`Combat/mob-spawn-pool.ts` maps each to the temperaments it lets in),
`mob_despawning` (`distant` |
`never`, the latter for dungeon worlds that must be cleared),
`dungeon_portals` (`enabled` | `disabled`: whether rifts to dungeons open
near the players — see `dungeons`), `building` (`enabled` | `disabled`:
whether players may place and break blocks, till and sow — dungeon worlds
are created disabled, which is what keeps their walls standing; see
`voxel-blocks`), `pvp` (`enabled` | `disabled`: whether players may hurt
each other — with it disabled a player's melee strike passes over the
other players and their damaging projectiles fly straight through them,
while monsters still bite and heals and buffs still land; a dungeon world
takes the setting of the world its rift opened in, the tutorial world is
created disabled) and
`inventory_on_death` (`keep_all` | `drop_all` | `keep_equipment`: what a
killed player's pockets do — see the `inventory-and-items` skill, "Death")
are per-world settings: the row is seeded from `DEFAULT_MOB_SPAWNING` /
`DEFAULT_MOB_DESPAWNING` / `DEFAULT_DUNGEON_PORTALS` /
`DEFAULT_INVENTORY_ON_DEATH` / `DEFAULT_BUILDING` / `DEFAULT_PVP` (or the test world's own
values; test worlds keep rifts off) when the world is first created, the stored row wins
afterwards, and all of them ride into the world worker's game state through
the `init` message. `mob_spawning`, `inventory_on_death`, `dungeon_portals`,
`building` and `pvp` can be switched later by an admin (`/mobs`, `/ondeath`,
`/dungeonportals`, `/building` and `/pvp`, below); `mob_despawning` has no
command yet. Adding such a setting
touches `WorldDefinition.ts`, the game state schema and
`createDefaultGameState`, `LorahworldServerConfig` + the server app's
`utils/config.ts` + the package's `config/default-game-server-config.ts`, a
`worlds` migration + `tables/worlds.ts` + `world-row-mapping.ts` +
`createWorld` / `ensureWorldExists` (and their in-memory twins in
`storage/InMemoryGameServerStorage.ts`), both world runtimes (the app's
`world/world-runtime.ts`, `local/in-process-world-runtime.ts`) /
`WorldHandle` / `world-messages` / `world-worker`, `WorldDeletionController`,
`ITestWorldDefinition`, the admin worlds page and the wiki's test world
stats. (`atmosphere`, migration 00013, followed exactly this path;
`inventory_on_death`, migration 00015, followed it with an admin command
on top — copy that pair of changes for the next switchable setting;
`dungeon_portals`, migration 00020, `building`, migration 00023, and
`pvp`, migration 00028, are the latest to have done so.)

## Atmosphere & weather

A world's **atmosphere type** is fixed per world (`worlds.atmosphere`,
`DEFAULT_ATMOSPHERE` env / `default_atmosphere` config for new worlds, a
test world's own `atmosphere` field) and is an entry in the registry
`packages/lorahworld-common/src/Atmosphere/AtmosphereType.ts`:

| Id | Daylight cycle | Look | Sun, moon & stars | Weather |
| --- | --- | --- | --- | --- |
| `overworld` (default) | follows the clock | deep blue zenith paling to a light horizon by day, a warm dusk glow round the rising / setting sun, near-black at night; fog closing in at 50–95 % of the view distance, a dawn mist | sun by day, moon (pale by day) and stars by night (clear enough weather only) | clear / cloudy / fog / rain / storm spells rolling on the transition table |
| `fair` | follows the clock | the overworld's look (spread from it), but no dawn mist | as the overworld | clear / partly cloudy only — never cloudy, fog, rain or storm, so nothing closes the view in; the tutorial world's (`TUTORIAL_WORLD_ROW_SETTINGS`, migration `00027` moved existing rows) |
| `cavern` | none (night look around the clock) | near-black sky, dense dark fog, dim light | none — no open sky | fixed clear (no transitions) — for dungeon worlds |

Each entry (one file per type in `Atmosphere/atmosphere-types/`) carries its
`look` — the horizon colors `sky_day` / `sky_night` (the fog's and the
background's color), the overhead `zenith_day` / `zenith_night`, the
`dusk_glow` color, ambient and directional intensities, `fog` (world units,
or null), `view_fog` (fractions of the client's view distance — the
streamed world's radius, render distance × chunk size — so the land fades
out just before it ends, or null), `dawn_mist` (how far a morning mist pulls
the fog in at sunrise) and the `sun` / `stars` / `moon` flags — and a
`weather` pattern (`initial`, spell length range in seconds, and
per-condition weighted `transitions`; an empty table means fixed weather).
`WeatherCondition.ts` is the second registry (one file per condition in
`Atmosphere/weather-conditions/`): `clear` / `partly_cloudy` (white
clouds drifting over a blue sky: cover 0.45, a touch of overcast, no fog
pulled in — only the `fair` atmosphere rolls it) / `cloudy` / `fog` /
`rain` / `storm`, each with the modifiers it applies to whatever atmosphere it
happens in (`overcast` grey blend, light and fog multipliers,
`celestial_visibility` — how much of the sun, moon and stars shows through:
1 clear, 0.85 partly cloudy, 0.25 fog, 0 cloudy, rain and storm —, `precipitation` and its
`precipitation_intensity` (rain 1, storm 1.6), `cloud_cover`,
`wind_strength` and `lightning_per_minute` (storms only)). Adding a weather
condition or an atmosphere type is adding an entry: the simulation, the
wire, the client renderer, the worlds page, the `/weather` command and the
`/docs/atmospheres` wiki page all walk the tables; the client's
per-condition tables (`bird-conditions.ts`, `ambience-factors.ts`) are
`Record<WeatherCondition, …>`, so the typecheck asks for a new condition's
entry there. The PR screenshot bot shoots only the overworld's own
conditions (its `WEATHER_SHOTS`). Outdoor life asks `isOpenSkyAtmosphere`
(the type's `look.sun`), never for the `overworld` id, so a new open-sky
type keeps its butterflies, fireflies and falling leaves.

**The moon** is the clock's, like the sun: `Atmosphere/moon.ts` gives the
cycle phase (0 new → 0.5 full over `MOON_CYCLE_DAYS`, offset so a new world's
first midnight is a full moon), its illumination and phase names, and
`isBloodMoon` (one full moon in `BLOOD_MOON_EVERY_FULL_MOONS`, the same
cycles on every world's clock). The client's sky dome stains the night red
under a blood moon.

**Sun, moon and stars are the atmosphere's call, so a world's `atmosphere` setting
is what keeps them out of an underground world.** A dungeon world is created
with the `cavern` atmosphere (or a new type with `sun: false, stars: false`),
and no weather or clock can put a sun or stars in its sky. The pure
`Atmosphere/celestial-visibility.ts` (`resolveCelestialVisibility`, called by
`resolveAtmosphereLook`, which returns `sun_visibility` / `star_visibility`)
decides how strongly each shows: the sun needs `look.sun` *and* a daylight
cycle, times the weather's `celestial_visibility`; the stars need
`look.stars`, times the weather's visibility, times `getStarlightFactor` —
they come out as the daylight falls below 0.5 (sunset) and are all out at
full night; the moon needs `look.moon`, times the weather's visibility,
times `getMoonNightFactor` (pale — `MOON_DAYTIME_VISIBILITY` — by day,
brightening below daylight 0.75). `resolveAtmosphereLook` also returns the
zenith, the dusk glow and its strength (peaked with the sun on the horizon,
dulled by overcast, a share of it warming the horizon and so the fog), the
fog (`atmosphere-fog.ts`: the nearer of the fixed and the view fog, times the
weather's multiplier and the dawn mist — `getDawnMistFactor(phase)`, thickest
from sunrise to just after, gone by mid-morning), `moon_light` (raising the
night's ambient by `MOONLIGHT_AMBIENT` at a clear full moon), cloud cover,
wind strength and lightning rate (all 0 where there is no open sky), given
the optional `phase`, `moon_cycle_phase` and `view_distance` inputs. Tests: common `Atmosphere/celestial-visibility.test.ts`, client
`game/world/atmosphere/celestial-sphere.test.ts` and `star-field.test.ts`,
`game/world/textures/sun-sprite.test.ts`, and the wiki's `wiki-stats.test.ts`.

**Weather is live, server-authoritative state, never persisted.** The game
state holds `atmosphere`, `weather` and `next_weather_change_tick`;
`createDefaultGameState` starts a world in its atmosphere's `initial`
condition. `Atmosphere/weather-simulation.ts` is the pure step
(`advanceWeather`: schedule the end of the current spell, draw the next
condition when it is up; `setWeather`: the admin override, which starts a
fresh spell so it is not rolled away a tick later) called from the builder's
`advanceWeather()` in `game-loop/simulate/simulate.ts`. Every `timeSync`
carries `atmosphere` and `weather` next to `world_time`.

**Client: the atmosphere frame.** `game/world/atmosphere/WorldAtmosphere.tsx`
(mounted by `scene.tsx`) resolves, once per frame at
`ATMOSPHERE_FRAME_PRIORITY` (before every renderer that reads it), the
shared **atmosphere frame** — `atmosphere-frame.ts` (the `IAtmosphereFrame`
shape) / `atmosphere-frame-instance.ts` (`atmosphereFrame`, a plain
module-level object like `sceneLighting`: reading it costs nothing and never
re-renders React). `advance-atmosphere-frame.ts` (pure but for mutating the
frame; tested) reads the latest `timeSync`, smooths the world clock between
syncs (`world-clock-smoothing.ts`: carried forward by the frame time, never
stepping back by a hair, reset by a jump), resolves the look for the clock's
phase, the moon's cycle and the client's view distance (`currentViewDistance`:
effective render distance × chunk size) and eases the frame toward it: sun and
moon directions (`celestial-sphere.ts`, the moon `getMoonDirection` — the sun's
place the cycle's share of a day earlier), visibilities, the horizon / zenith /
dusk glow colors, fog, light intensities, cloud cover, precipitation,
lightning rate, the wind (`wind.ts`: heading wandering over minutes and gusts
over seconds, both off the world clock, strength from the weather) and how
wet the world is (`wetness`: soaks over seconds of rain, dries over a minute
or two). Then what the camera is over: the ground material under it
(`terrainSurfaceTypeSampler`, the terrain index's `sampleSurfaceType`) gives
the air its **mood** (`ground-mood.ts`, a registry: a warm haze over sand, a
white glare over snow and ice, a grey murk over the dead forest's dirt —
tinting the horizon and thickening the fog, eased over seconds) and decides
whether precipitation falls as snow (`snow-fraction.ts`: over snow and ice,
and over the snow line whatever the ground); open water under the camera
(`useUnderwaterStore`) closes the fog right in to a blue-green and hides the
sky (`sky_occlusion`, which every sky renderer multiplies in). `haze` (how
far the sky washes toward the fog color — a little in rain, mostly in fog,
wholly under water) and `lightning_flash` (the brightness of the sky this
instant, from `lightning.ts`'s deterministic strike schedule: one-second
slots rolled from the world seed — `atmosphere-hash.ts`, `worldSeed` of the
world id — so every player sees the same flash) round it off. The first look
resolved from the world's clock after the scene mounts (on join) replaces the
clear-day connecting placeholder outright (`atmosphereBlendFactor`), so
joining at night opens on the night sky; everything else eases, so weather
changes and world swaps fade instead of popping. `scene.background` and
`scene.fog` take the frame's fog color and distances — after the arrival's
mist (`world-arrival/arrival-mist.ts`) has drawn them in, for the couple of
seconds the player is arriving in the world (see `character-and-camera`,
"Arriving in a world").

**Client: the sky.** Everything in the sky sits on a sphere following the
camera, drawn in the opaque pass *after* the world, depth-tested against it
but writing no depth, so only the sky the world leaves showing is shaded
(`SKY_DEPTH_TEST`; the sphere sits inside the far plane and beyond anything
the fog lets show; `sky-layer.ts` gives
the render orders: the dome, then the stars, aurora and shooting stars,
then the sun and the moon, then the clouds and the lightning bolts).
`SkyDomeRenderer.tsx` (`sky-dome-material.ts`) paints the sky from the
horizon color up to the zenith with the dusk glow pooling round the sun's
bearing, the horizon color below the horizon (so the land fading into the
fog melts into the sky), washed toward the fog by `haze`, flashed white by
lightning and stained red by a blood moon. The sun and stars are drawn by
`SunRenderer.tsx` (a pixel-art disc plus an additive glow,
`textures/sun-sprite.ts`) and `StarsRenderer.tsx` (a seeded point cloud,
`star-field.ts`, with its shader in `star-material.ts`: whole-pixel squares
that twinkle and fade toward the horizon), both reading the frame.
The sun's **lens flare** (`lens-flare/`, mounted as `LensFlare`; the game
menu's Graphics → Lens Flare, on by default) is drawn over everything in
one instanced draw call: the rows of `lens-flare-elements.ts` — a glow and
a starburst on the sun, ghosts and rings strung along the line through the
middle of the view; adding a row adds a piece — each a sprite of the pixel
atlas `textures/lens-flare-sprites.ts`, placed in the vertex shader
(`lens-flare-material.ts`) from the sun's direction and the camera the
frame is drawn with (scene `useFrame`s run before the camera's, so a place
worked out on the CPU would trail the sun by a frame). A flare cannot read
the depth buffer, so how much of the sun the eye sees comes from rays
(`lens-flare-occlusion.ts`: five across the disc, each stopped by a block
that casts a shadow, by the terrain, or by a clouded cell of the drifting
cloud field — `weather/clouds/cloud-cell-lookup.ts`, the cloud shader's own
lookup on the CPU), traced two a frame and eased
(`lens-flare-visibility.ts`; all five at once on the first look, so turning
toward a hidden sun never flashes one). Its strength is that share ×
`sun_visibility` × (1 − `sky_occlusion`) × the sun's horizon fade ×
(1 − `haze`), fading as the sun leaves the frame (`lens-flare-layout.ts`);
hidden, it traces nothing. All pure and tested but the component; span
`sky.lensFlare`.
`celestial-sphere.ts` is the pure geometry: one sky sphere turning about a
pole raised `CELESTIAL_LATITUDE_RADIANS` over the northern horizon, the sun
on its equator (rising due east at phase 0, highest in the south at noon,
setting due west — crossing the horizon exactly when `getSunHeight` does),
the stars fixed on it and wheeling through the night; the sun fades below
the horizon and tints orange near it. The scene's lights are `SceneLights.tsx`
(with `lights/` beside it). A directional light follows the sky
(`lights/sky-light.ts`): the sun by day — golden-orange low in the sky (its
sprite's tint), white overhead, washed out by cloud — and a modest
silver-blue moonlight (`MOONLIGHT_INTENSITY` × the frame's `moon_light`) by
night, red on a blood moon; each fades out as it nears the horizon, the
light crossfades between them, and it never comes from below an elevation
of `MIN_LIGHT_ELEVATION_Y`. The sun's strength is the registry's
`directional_intensity`; what a low or set sun cannot deliver (twilight)
goes to the sky's diffuse light. A world without an open sky (a cavern)
keeps the old fixed light, unshadowed. The flat ambient is a hemisphere
light (`lights/hemisphere-light.ts`): the sky's color, partly (more at
night), over a warm bounce off the ground under the camera, at the
registry's ambient intensity plus the lightning flash; `lighting-balance.test.ts`
holds the day as bright as the old fixed light was. With the game menu's
Graphics → Shadows on (`useGraphicsSettingsStore`, off by default; Low /
Medium / High quality), the light casts PCF soft shadows from a camera
following the player in whole texels (see `client-performance`, "Shadows").
`sceneLighting` (ambient, directional, `light_direction`, `light_color`,
sky) is what the water reads, and its `shadow_strength` what the contact
shadows under characters and mobs hold back by (see `client-performance`,
"Shadows"). A held torch (`items/held-light/`, see
`inventory-and-items`) lights its bearer's surroundings through the point
light pool. `night-sky/` and `weather/` hold
the moon, shooting stars, aurora, clouds, rain, snow and lightning (below);
`world/birds/`, `world/life/` and `audio/ambience/` (mounted in `scene.tsx`)
follow the same frame. `TimeSyncProvider` also mirrors the atmosphere +
weather into `game/stores/useWorldAtmosphereStore.ts` (written only on
change) for anything that reacts to the weather rather than sampling it
per frame — the debug handle's `getWorldWeather()` / `setWeather()`
(`hooks/useExposeGameDebugHandle.ts`) are what the PR screenshot bot uses
to switch and then confirm the weather before shooting (it shoots every
condition); its `setTime()` runs the admin `setTime` command for the bot's
midnight-stars and morning-sun shots.

**Client: the night sky** (`night-sky/`, mounted by `WorldAtmosphere` as
`NightSky`) draws the moon, shooting stars and the aurora from the frame;
each renderer is always mounted (so the shader warm-up compiles it) and
hidden while invisible. **The moon** (`MoonRenderer`) is a 16×16 pixel-art
disc (`textures/moon-sprite.ts`) on the sky sphere at `moon_direction`,
turned to face the camera (`moon-shading.ts`), with a stepped additive glow
at `MOON_GLOW_RENDER_ORDER`. Its shader (`moon-material.ts`) lights each
texel by whether the ball's surface there faces the sun
(`writeSunInMoonDiscFrame`, mirrored by `getMoonSurfaceLight` in tests), so
the terminator sweeps through the cycle — waxing moons lit on their sunward
western side, waning on the eastern — and the lit share matches
`getMoonIllumination`. The unlit part is filled with the sky dome's color
behind it (`sky-color-toward.ts`, **the dome shader's sum on the CPU — keep
the two in step when changing `sky-dome-material.ts`**) plus
`MOON_EARTHSHINE`, solid only while stars show (`getMoonDarkSideCover`).
Opacity is `moon_visibility × (1 − sky_occlusion) × getSunHorizonFade`; the
tint goes amber near the horizon and red on a blood moon (`writeMoonTint`,
eased). **Shooting stars** (`shooting-stars.ts`, `ShootingStarsRenderer`) are
rolled per 2 s slot and lane from `atmosphereHash(world_seed, slot, lane, …)`
against the smoothed `world_time_ms`, so every player sees the same meteor;
streak quads are rewritten in place each frame (`shooting-star-streaks.ts`,
span `sky.shootingStars`), shown only when
`star_visibility × (1 − sky_occlusion)` is high. One night in
`METEOR_SHOWER_NIGHTS_ONE_IN` (`meteor-showers.ts`, `isMeteorShowerNight`,
per `night-index.ts`'s sunset-to-sunset night) runs
`METEOR_SHOWER_RATE_MULTIPLIER`× the rate from one radiant. **The aurora**
(`AuroraRenderer`, `aurora-band.ts`, `aurora-material.ts`) shimmers on a band
low over the north while the camera is over snow or ice (eased coldness,
`aurora-visibility.ts`): visibility ≈ `star_visibility × coldness ×
(1 − sky_occlusion) × getAuroraActivity`. **The moon matters to the server:**
`game-tick.ts` stamps `state.world_time_ms` beside `daylight_cycle`, and the
mob spawner runs `resolveMoonMonsterSpawnMultiplier`
(`GameState/simulation/moon-monster-spawns.ts`) → `getMoonMonsterSpawnMultiplier`
(`Atmosphere/moon.ts`: ×2 through a blood moon night, ×0.75 on other
full-moon nights, the latter thinned by the weather's
`celestial_visibility`; only where the atmosphere has a moon and a daylight
cycle) to scale the hostile cap and spawn interval
(`Combat/moonlit-mob-spawning.ts`; see `combat-and-mobs`). The wiki's
atmospheres page has a "Night sky" section
(`app/docs/atmospheres/night-sky-wiki-*.ts(x)`). Tests: `night-sky/*.test.ts`,
`textures/moon-sprite.test.ts`, common `Atmosphere/moon.test.ts` and
`GameState/MoonMonsters.test.ts`.

**Client: the weather** (`weather/`, mounted by `WorldAtmosphere` as
`WeatherEffects`), all mounted from the start and hidden while it has
nothing to show. **Clouds** (`clouds/`): one layer of blocky cells high over
the world (`cloud-layer.ts`: undersides at `CLOUD_BASE_HEIGHT` 60,
`CLOUD_THICKNESS` 4, cells `CLOUD_CELL_SIZE` 12 wide) read from the cloud
field (`textures/cloud-cells.ts`: a tiling 128² grid whose red channel ranks
each cell, spread evenly, so cover `c` clouds exactly a share `c` of the
cells; green is a per-cell shade). `CloudRenderer` draws them in the sky
layer at `CLOUD_RENDER_ORDER` with a shader (`cloud-glsl.ts`) that walks the
field's cells along each line of sight through the slab — boxes with
undersides, tops and sides overhead and at the horizon, no geometry or
depth. Coverage follows the eased `cloud_cover`; the drift
(`cloud-drift.ts`) is read off the world clock and seed (the prevailing wind
heading plus the closed-form integral of `wind.ts`'s wander, at one steady
`CLOUD_DRIFT_SPEED` — the wind's strength history is not shared between
clients, so the drift speed does not follow it), so every client sees the
same clouds; positions are wrapped into one tile of the field in double
precision before they reach the shader. `cloud-shading.ts` colors them from
the frame — white with pale undersides by day, grey to slate as the weather
overcasts, dim blue-grey at night (silvered by the moon) — and the shader
adds the dusk glow toward the sun, the lightning flash (brighter toward the
strike flashing now, `getFlashingLightningStrike`), the fade into the
horizon and the rain and storm murk, and hides them in fog; hidden at
`cloud_cover` 0 (caverns) and under water. **Lightning bolts**
(`lightning/`): `LightningBoltRenderer` takes the frame's new strikes from
`lightning-strike-tracker.ts` (the schedule between the last and this
frame's `world_time_ms`, no replay after a clock jump) into three slots,
each a jagged, forking bolt shaped by `shape_seed`
(`lightning-bolt-shape.ts`, midpoint displacement) from the cloud base to
below the ground at the strike's bearing and distance, turned to face the
viewer, flickering with `getLightningFlashProfile` over a faint afterglow
(`lightning-bolt-look.ts`) — world-space, additive, depth-tested (nearer
hills hide its foot), unfogged. **Rain and snow** (`precipitation/`):
particles fixed in a tile of falling space that drifts with the fall and the
wind; the vertex shader shows each at the repeat landing in the box round
the camera (`precipitation-box.ts` / `precipitation-glsl.ts`), so per frame
it is only uniforms and a draw range. `precipitation-look.ts` turns
`precipitation` (1 rain, 1.6 storm), `snow` and an exposure eased to 0 under
`sheltered` or `underwater` into counts, opacity, streak length and fall
speed; rain streaks slant along the wind, snow is whole-pixel flakes
(crosses up close) fluttering on it. **On the terrain:**
`TerrainWeatherDriver` writes the terrain materials' shared weather uniforms
once a frame (see the `terrain` skill): the cloud field's drifted origin,
the cover, the cloud shadow strength (`cloud-shadow.ts`: by day, under
broken cloud only), `wetness` and the sky color the puddles mirror. Spans
`weather.clouds`, `weather.lightning`, `weather.rain`, `weather.snow`.

**Client: weather on the blocks and the water.** Blocks sway and wet
(`world/blocks/weather/`, see `voxel-blocks`): every block material is
patched when it is made and reads one shared uniform set
(`blockWeatherUniforms`) that `BlockWeatherDriver` (mounted by
`BlocksRenderer`) writes once a frame from `atmosphereFrame.wind` (force =
`wind.speed / MAX_WIND_SPEED`, so gusts show) and `atmosphereFrame.wetness`.
**Shelter:** `atmosphere/shelter/ShelterProbe` (mounted by `WorldRenderer`,
at `ATMOSPHERE_FRAME_PRIORITY`) writes `atmosphereFrame.sheltered` — true
when a solid block stands over the camera's column within
`SHELTER_REACH_CELLS` (24); leaves, plants and portals are not shelter, so
it still rains under trees. It looks again only when the camera changes
cell or the blocks store changes; `solid-columns.ts` indexes a chunk
record's solid columns the first time one is asked for (one `WeakMap` entry
per record), and the ground splashes share it (`loadedSolidColumnAt`). Rain,
its splashes and its sound stop under shelter. **Rain on surfaces**
(`world/water/`, see `terrain`): rings on open water (`rain-rings.ts`, the
water shader's `uRain` = `rainRingDensity(precipitation, snow)`) and little
crowns of spray on the ground and block tops round the camera
(`RainSplashes`, never into water), hidden while dry, snowing, sheltered or
under water. The rings and splashes run on each client's own clock.

**The soundscape follows the frame too.** `game/audio/ambience/` (mounted as
`AmbienceAudio` in `game/scene.tsx`) reads `atmosphereFrame` every frame once
the player's first gesture has unlocked audio: a pure mixer
(`resolveAmbienceMix`) crossfades a looping bed — wind by `wind.speed` /
`gust` (louder on peaks, a whistle there), rain by
`precipitation × (1 − snow)` (muffled when `sheltered`), surf near open
water, the cave drone in the `cavern` atmosphere, a muffled rumble and a
low-pass over everything `underwater` — and schedules birdsong by day and
crickets by night from `daylight`, `phase`, `weather` and `camera_ground`.
Thunder rolls after each strike from `lightning.ts`
(`getLightningStrikesBetween` with `world_seed` and
`look.lightning_per_minute`), delayed by `getThunderDelayMs`, so it stays in
step with the flash on every client. A new weather or atmosphere is heard as
soon as the mixer's tables (`ambience-factors.ts`) have an entry for it. See
the `client-audio` skill. The ambient life (`world/life/`) and the birds
(`world/birds/`) follow the frame as well — see the `ambient-life` skill.

**Admin `/weather <clear|partly_cloudy|cloudy|fog|rain|storm> [world]`** → `setWeather` (ack) →
`admin/WorldWeatherController.ts`, which targets the named world or every
loaded world through `WorldManager.setWorldWeather` — the handle remembers
the atmosphere it loaded with, so a world whose atmosphere cannot have the
condition is reported as `unsupported` (the ack lists them) and an unloaded
world as `not_loaded`; nothing is written to the database. Applied ones go
`setWeather` worker message → `GameLoop.setWeather` → the discrete action
queue as a `TAdminWorldCommand` (`GameState/admin-world-commands.ts`) →
`process-inputs.ts` → `applySetWeather`. Tests: common
`Atmosphere/Atmosphere.test.ts`, server `game-loop/GameTickWeather.test.ts`,
`admin/WorldWeatherController.test.ts`, the `setWeather` block of
`setup-connection-handlers.test.ts`, client `chat-commands.test.ts` and
`wiki-stats.test.ts`.

**Admin `/mobs <standard|peaceful|no-mobs> [world]`** → `setMobSpawning` (ack) →
`admin/WorldMobSpawningController.ts`, which follows `setTime`'s shape:
persist first (`db/queries/worlds/setWorldMobSpawning.ts` writes the
`worlds.mob_spawning` column of the named world, or every world, and
returns the updated rows), then push into each updated world that has a
running worker (`WorldManager.setWorldMobSpawning` → `setMobSpawning`
worker message → `GameLoop.setMobSpawning` → the discrete action queue as a
`TAdminWorldCommand` → `process-inputs.ts` → `applySetMobSpawning` →
`GameState/simulation/apply-set-mob-spawning.ts`). Inside the tick, the
switch also **clears the mobs the new setting keeps out** — `peaceful` the
monsters (structure guards included; the animals stay and keep spawning by
day), `no-mobs` every mob —, logging each as a
`mobDespawned` with reason `despawned` (clients drop them with no death
effect), and any setting resets the spawn timer so a world turned back
to `standard` starts its interval fresh. The admin worlds page and the
wiki name the settings through the client's `lib/mob-spawning-labels.ts`. The ack lists the worlds written
and the `live_worlds` subset that had a worker; an unloaded world boots
with the new setting. The PR screenshot bot uses this (through the debug
handle's `setMobSpawning` / `getMobPositions`) to keep mobs out of its
shots — with `no-mobs`, since a peaceful world still has its deer. Tests: common `GameState/MobSpawningSetting.test.ts`, server
`game-loop/GameTickMobSpawning.test.ts`,
`admin/WorldMobSpawningController.test.ts`, the `setMobSpawning` block of
`setup-connection-handlers.test.ts`, client `chat-commands.test.ts`.

**Admin `/ondeath <keep_all|drop_all|keep_equipment> [world]`** →
`setInventoryOnDeath` (ack) → `admin/WorldInventoryOnDeathController.ts`,
the `/mobs` shape exactly: persist first
(`db/queries/worlds/setWorldInventoryOnDeath.ts` writes the
`worlds.inventory_on_death` column of the named world, or every world, and
returns the updated rows), then push into each updated world with a running
worker (`WorldManager.setWorldInventoryOnDeath` → `setInventoryOnDeath`
worker message → `GameLoop.setInventoryOnDeath` → the discrete action queue
as a `TAdminWorldCommand` → `process-inputs.ts` → `applySetInventoryOnDeath`
→ `GameState/simulation/apply-set-inventory-on-death.ts`). The rule is one
field the killing blow reads (`inventory-and-items`, "Death"), so switching
it decides the *next* death and touches nothing already dropped or carried.
The ack lists the worlds written and the `live_worlds` subset that had a
worker; an unloaded world boots with the new rule. Tests: common
`GameState/InventoryOnDeath.test.ts`, server
`game-loop/GameTickDeathDrops.test.ts`,
`admin/WorldInventoryOnDeathController.test.ts`, the `setInventoryOnDeath`
block of `setup-connection-handlers.test.ts`, client `chat-commands.test.ts`.

**Admin `/building <enabled|disabled> [world]`** → `setBuilding` (ack) →
`admin/WorldBuildingController.ts`, the `/ondeath` shape exactly, except
that with no world named `db/queries/worlds/setWorldBuilding.ts` writes
every world *but the dungeons* (like `/dungeonportals`): a dungeon's walls
stand because its building is off, so one is only opened up by name. Live:
`WorldManager.setWorldBuilding` → `setBuilding` worker message →
`GameLoop.setBuilding` → `TAdminWorldCommand` → `applySetBuilding` →
`GameState/simulation/apply-set-building.ts`; the next `timeSync` carries
it to the clients. Migration 00023 added the column (`enabled`) and turned
it off in every existing dungeon world; `describeDungeonWorld` creates new
ones with it off. Tests: common `GameState/BuildingSetting.test.ts`, server
`game-loop/GameTickBuilding.test.ts`, `admin/WorldBuildingController.test.ts`,
the `setBuilding` block of `setup-connection-handlers.test.ts`, client
`chat-commands.test.ts`.

**Admin `/pvp <enabled|disabled> [world]`** → `setPvp` (ack) →
`admin/WorldPvpController.ts`, the `/ondeath` shape exactly (no world named
writes every world, dungeons and the tutorial included):
`db/queries/worlds/setWorldPvp.ts` (or the in-memory store's `setPvp`)
writes `worlds.pvp`, then `WorldManager.setWorldPvp` → `setPvp` worker
message → `GameLoop.setPvp` → `TAdminWorldCommand` → `applySetPvp` →
`GameState/simulation/apply-set-pvp.ts`. The setting is read where a blow
lands — `isPvpEnabled` in `apply-melee-attack.ts` (the strike skips the
other players) and `simulate-projectiles.ts` (a player's damaging
projectile flies through them), and `canSourceHarmPlayer` in
`damagePlayer` as the backstop for any other player-dealt wound — so the
switch decides the next blow. Even with it `enabled`, members of one party
never wound each other (`arePlayersInSameParty`, the same three places;
see the `social` skill's *Parties*). It does not ride `timeSync`: the client
predicts no damage. Migration 00028 added the column (`enabled`) and
turned it off in the tutorial world's row; `describeDungeonWorld` copies
the origin world's. The worlds page, the create-world dialog and the
wiki's test world stats name it through `lib/pvp-labels.ts`. Tests: common
`GameState/PvpSetting.test.ts`, server `game-loop/GameTickPvp.test.ts`,
`admin/WorldPvpController.test.ts`, `dungeons/DungeonController.test.ts`,
the `setPvp` block of `setup-connection-handlers.test.ts`, client
`chat-commands.test.ts`.

`setTime` (admin, acknowledged; no world = every world) never rewrites
`time_epoch_ms`: the `worlds` row records the override
(`time_override_phase` / `_at_ms` / `_by_uid`) and `resolveWorldTimeEpochMs`
derives the effective epoch, so the clock keeps running from the new time
and an unloaded world picks it up on boot.
`packages/lorahworld-game-server/src/admin/WorldTimeController.ts` persists the
override (`db/queries/worlds/setWorldTimeOverride.ts`) and pushes the
resolved epoch into every live worker (`WorldManager.setWorldTimeEpoch` →
`setWorldTimeEpoch` worker message → `GameLoop.setWorldTimeEpochMs`).

## Movement friction

Each world stores `ground_friction` and `air_friction` (`worlds` row,
migration 00011, retuned by 00016): per-second coefficients on players'
horizontal velocity (`packages/lorahworld-common/src/physics/MovementFriction.ts`
— each fixed 1/60 s step keeps `1 - friction * dt`; 0 is frictionless, 60
stops a player in one step; the defaults 11 / 1.9 match Minecraft's footing
and air drag). Friction never sets a player's top speed: the movement push
is sized against it (`physics/PlayerMovementTuning.ts`,
`movementAccelerationPerStep`) so every world walks at `WALK_SPEED`, and
friction only decides how quickly players get up to speed and stop (icy
worlds slide, sticky worlds turn on a dime). Below a coefficient of 1.2
(`MAX_CONTROL_RETENTION`) the push stops shrinking, so a frictionless player
still accelerates — without bound. Air friction applies while airborne; a
player walking down a slope stays planted on it (`MAX_STEP_DOWN_HEIGHT`) so
hills no longer hand out the air rules. Migration 00016 moved rows still on
the old 6 / 1.2 defaults to the new ones; hand-tuned rows keep their values.
The values flow: `worlds` row → `ILoadedWorldTerrain.movement_friction`
→ the worker `init` message → `createDefaultGameState(world, settings)` →
`state.ground_friction` / `state.air_friction`, read by
`updatePlayerPositions` and announced on every `timeSync` (the client's
`TimeSyncProvider` pushes them into the prediction engine's
`setMovementFriction`). New worlds take `DEFAULT_GROUND_FRICTION` /
`DEFAULT_AIR_FRICTION` (`utils/config.ts`, `.env.example`; a default world
naming a test world takes the fixture's `movement_friction`), and the worlds
page shows them. Retuning an existing world today means updating its row and
reloading the world; there is no admin command yet.

Per-player friction is a separate multiplier: `ServerPlayerState.friction_multiplier`
(absent = 1) scales the world's coefficients for that player alone and is
broadcast in `playerStateUpdated` so `useSyncLocalPlayerFrictionMultiplier`
keeps prediction in step. A frictionless spell or ability sets it to 0 (and
restores it later) — nothing else needs touching.

## Admins

`admin/IAdminStore.ts` (`DbAdminStore.ts` in production) reads the `admins`
table; `ADMIN_UIDS` seeds rows on boot and `admin_uids` is stripped from the
public config. Every `serverPlayerList` entry carries `is_admin` (one
`list()` per list, not a query per player); the lobby shows an "Admin" badge.
The client learns its own admin status once per connection:
`GameServerAdminStatusWatcher` (mounted with the connection, beside the chat
watcher) queries the player list and keeps the active user's flag in
`game/stores/useActiveUserAdminStore.ts` (null until the list arrives;
`lib/resolveActiveUserAdmin.ts` is the pure lookup), and
`hooks/useIsActiveUserAdmin.ts` reads that store. It gates admin-only links
and decides what `/help` lists — display only; the gating that matters is
the server's, and pages and chat commands just render its refusal. The
server never pushes the player list, so an admin granted mid-session sees
the admin extras after reconnecting.

Admin socket commands all take an `ack` (see the `socket-events` skill) and
the chat prints the server's real outcome, including refusals:

| Chat command (`game/chat/chat-commands/commands/`) | Socket command | Server |
| --- | --- | --- |
| `/time <sunrise\|noon\|sunset\|midnight\|0..1> [world]` | `setTime` | `admin/WorldTimeController.ts` |
| `/weather <clear\|partly_cloudy\|cloudy\|fog\|rain\|storm> [world]` | `setWeather` | `admin/WorldWeatherController.ts` (loaded worlds only) |
| `/mobs <standard\|peaceful\|no-mobs> [world]` | `setMobSpawning` | `admin/WorldMobSpawningController.ts` (persisted + live; peaceful clears the monsters, no-mobs every mob) |
| `/ondeath <keep_all\|drop_all\|keep_equipment> [world]` | `setInventoryOnDeath` | `admin/WorldInventoryOnDeathController.ts` (persisted + live; decides the next death) |
| `/building <enabled\|disabled> [world]` | `setBuilding` | `admin/WorldBuildingController.ts` (persisted for every world but dungeons unless one is named + live; decides the next block edit) |
| `/pvp <enabled\|disabled> [world]` | `setPvp` | `admin/WorldPvpController.ts` (persisted for every world unless one is named + live; decides the next blow one player strikes another) |
| `/dungeonportals <enabled\|disabled> [world]` | `setDungeonPortals` | `admin/WorldDungeonPortalsController.ts` (persisted for every world but dungeons + live; disabling closes the open rifts — see `dungeons`) |
| `/heal [player]` | `healPlayer` | `admin/AdminPlayerCommandController.ts` |
| `/item <item> [quantity] [player]` | `giveItem` | `admin/AdminPlayerCommandController.ts` |
| `/xp <tree> <amount> [player]` | `grantSkillExperience` | `admin/AdminPlayerCommandController.ts` (see `skill-trees`) |
| `/loadout [player]` | `grantLoadout` | `admin/AdminPlayerCommandController.ts` → `apply-admin-grant-loadout.ts`: every skill tree maxed with every skill learned, then one of each ability weapon (every staff + the iron sword) with its abilities bound, hotbar slots first, then the backpack; what does not fit is reported, never dropped. Works on the dead and not-yet-spawned; each run hands out another set. |
| `/god [on\|off] [player]` (toggles without on/off) | `setGodMode` | `admin/AdminPlayerCommandController.ts` → `apply-admin-set-god-mode.ts`: invulnerability — the world's `player_god_mode` marks the player and `damagePlayer` takes nothing off them (monsters, arrows, spells, other players; `/suicide` still works). The main thread's `WorldManager` remembers it (`setPlayerGodMode`) and stamps `god_mode` on the player's every later `WorldJoinRequest`, so it follows them through swaps, portals and rifts until switched off or the server restarts; leaving a world clears the world's own mark. |
| `/gamemode <survival\|spectator\|map-editor> [player]` (alias `/gm`; the usage walks `gameModeIds`) | `setGameMode` | `admin/AdminPlayerCommandController.ts` → `apply-admin-set-game-mode.ts`: puts the player in a game mode (see "Game modes" below); an `admin_only` mode (the map editor) is refused for a player who is not an admin (`opts.admins`). Like `/god`, the main thread's `WorldManager` remembers it (`setPlayerGameMode`) and stamps `game_mode` on the player's every later `WorldJoinRequest`, so it follows them through swaps, portals and rifts until switched back or the server restarts; leaving a world clears the world's own record. Works on the dead and not-yet-spawned; the ack names the mode now and before. |
| (the map editor's prefab tool and terrain brush) | `placePrefab`, `editTerrain` | `admin/AdminPlayerCommandController.ts` → `simulation/map-editor/`: the requester is the target and must be in a mode that `edits_map` — see the `map-editor` skill |
| `/rift [<dungeon type id>] [player]` (`old_crypt`, `catacombs`, `barrow`, `spider_warren`, `golem_forge`, `demon_castle` — the usage walks `dungeonTypeIds`) | `openDungeonPortal` | `admin/AdminPlayerCommandController.ts` → `apply-admin-open-dungeon-portal.ts`: a rift to a fresh dungeon right in front of the player (a random dungeon when unnamed), whatever the world's setting; refused inside a dungeon or with no level ground near |
| `/world <id> [create]` | `swapWorld` | `world/WorldSwapController.ts` (never into the tutorial world — see the `tutorial` skill) |
| `/worlds` | `queryWorlds` | `socket-handlers/admin/queryWorlds.ts` (the worlds page's listing: one chat line per stored world, by id — name, generator, atmosphere, loaded / player count; `commands/worlds.ts`'s `describeWorldListing`) |
| `/announce <message>` | `sendServerAnnouncement` | no controller: the handler emits `serverMessage` to every socket and acks the recipient count |
| `/perf` | `queryServerPerformance` | `socket-handlers/admin/queryServerPerformance.ts` → `perf/ServerPerfMonitor.ts`: the latest performance report of every running world and the main thread (see `server-performance`) |
| (`/game/worlds` page) | `queryWorlds`, `createWorld`, `deleteWorld` | `WorldManager`, `admin/WorldCreationController.ts`, `admin/WorldDeletionController.ts` |
| `/portal <id\|clear>` (client-local) | — | sets `game/stores/usePortalDestinationStore.ts` |

Each socket command's handler is `socket-handlers/admin/<command>.ts` in the
server (e.g. `setTime.ts`), which calls the controller in the last column.

### Game modes

`packages/lorahworld-common/src/GameModes/` is the registry of how a player
takes part in the world: `survival` (everyone, by default), `spectator`
and `map-editor` (an admin's building mode — its tools are the
`map-editor` skill).
A mode is flags (`GameModeDefinition`), and the code reads the flags, never
the id — adding a mode is an id in `GameModeId.ts` and a definition in
`game-modes/`:

| Flag | Survival | Spectator | Map editor | Read by |
| --- | --- | --- | --- | --- |
| `movement` | `walking` | `noclip_flight` | `noclip_flight` | `stepPlayerMovement`'s `movementMode` — the server's `updatePlayerPositions` and the client's prediction (`IPhysicsEngine.setPlayerMovementMode`, synced by `game/hooks/useSyncLocalPlayerMovementMode.ts`); see `movement-physics` |
| `visible` | yes | no | yes | the post-tick broadcast sends an unseen player's `playerMoved`, `playerSpawned` and `playerSpawnScheduled` to their own room only (`whereaboutsAudience`, `game-loop/post-tick-broadcast/whereabouts-audience.ts`), so nobody else learns where they are; every client forgets an unseen remote player's movement when their `playerStateUpdated` says so (`useHandlePlayerStateUpdatedEvent`), which unmounts their character and takes them out of the birds' and water's reckoning |
| `tangible` | yes | no | no | the builder's `tangiblePlayers` — the living-player list handed to the combat, block-edit, dropped-item and dungeon steps — so monsters never set on them or spawn round them, garrisons and rifts ignore them, blows, arrows and spells pass through, auras skip them, they pick up nothing, a block can be placed where they fly and they do not breathe (no drowning) |
| `interacts` | yes | no | no | `process-inputs.ts` drops their `WORLD_INTERACTION_INPUT_TYPES` (attacks, casts, the bow, block edits, farming, chests, drops, eating) before the builder sees them (`canPlayerMakeInput` → `isInputAllowedInGameMode`, which lets an `edits_map` mode's block edits through); `detectPortalContacts` skips them; the client's `useCombatControls` press, the placement preview and the farm / chest hints stay quiet (`game/hooks/usePlayerGameMode.ts`) |
| `invulnerable` | no | yes | yes | `isPlayerInvulnerable` (god mode *or* the mode) in `damagePlayer` and drowning; `/suicide` still works |
| `edits_map` | no | no | yes | the map editor's block hands, reach, prefabs and terrain brush — see `map-editor` |
| `admin_only` | no | no | yes | `setGameMode` refuses to put a non-admin in the mode |

The mode lives in the world state's `player_game_modes` (absent = survival)
and rides on every `playerStateUpdated` as `game_mode` (only outside
survival). Switching (`resolveSetGameMode`) settles what the old mode left:
a break in progress is let go (`blockBreakingStopped`), a drawn bow lowered,
a held breath forgotten, and a flier landing back in `walking` is set down
at rest clear of every block (`bodyClearHeight`, like a spawn). The HUD's
`hud/GameModeBadge.tsx` names the mode and how a flier moves (jump rises,
crouch sinks, sprint flies faster); footsteps stay silent in flight. Tests:
common `GameModes/GameModes.test.ts`, `GameState/Spectators.test.ts`,
`physics/flight/NoclipFlight.test.ts`, server
`game-loop/GameTickSpectators.test.ts`, the `setGameMode` blocks of
`AdminPlayerCommandController.test.ts` and `setup-connection-handlers.test.ts`,
client `commands/gamemode.test.ts`.

Player commands (no admin gating) live in the same registry: `/suicide` →
the fire-and-forget `suicide` event (`WorldManager.forwardInput` stamps the uid,
the loop's `applySuicide` kills the player outright, unmitigated by Defense,
and the ordinary respawn flow takes over — see the `combat-and-mobs` skill);
`/exit` (alias `/disconnect`) is client-local: the chat context's
`disconnect()` closes the socket (the server treats it as a `playerLeave`)
and routes to `/connect` — `hooks/useLeaveGameServer.ts`, the same flow as
the dashboard sidebar's "Leave Server" button. A
command's `aliases` are resolved by `runChatCommand` and printed on the
command's own `/help` row rather than as separate entries. `/clear` is
client-local too: it empties this client's chat history (`useChatStore`'s
`clearMessages`), nobody else's.

**The chat command registry.** `game/chat/chat-commands.ts` is a barrel over
`game/chat/chat-commands/`: one module per command in `commands/`,
assembled by `registry.ts` (`CHAT_COMMANDS`, and `CHAT_COMMANDS_BY_NAME`
with the aliases), shared argument parsers in `arguments.ts`, and
`acknowledged-command.ts`'s `reportAcknowledgement`, which prints an
acknowledged request's success line (or lines — `/worlds` prints one per
world), the server's refusal ("Could not …: reason") or the request failing. A command marked `adminOnly` is one the
server refuses for non-admins (the server does the gating). `/help` lists
commands per viewer: the chat context carries `isAdmin` (both chat inputs
pass `useIsActiveUserAdmin() === true`), and
`filterChatCommandHelpForViewer` gives admins every command, admin-only
ones badged, and everyone else only the commands they can run — so players
are not shown commands the server would refuse them. Non-admins can still
type an admin command; they get the server's refusal. `/help` does not
print lines: it hands those rows (`help-entries.ts`'s
`listChatCommandHelp(CHAT_COMMANDS)`: name, arguments split off the usage,
description, aliases, `adminOnly`) to the context's `addCommandHelp`, which
stores one `command_help` chat message;
`components/game-server-chat/ChatCommandHelpTable.tsx` renders it as a
table — admin-only commands in red with an "Admin" badge — in both the
lobby panel (`ChatPanelMessageLine`) and the in-game overlay
(`ChatOverlay`). Both chat inputs bind their output to the store through
`game/chat/chat-store-output.ts`. The same registry is the wiki's
`/docs/chat-commands` page (see the `wiki-docs` skill), so registering a
command documents it in both places; the wiki lists every command,
admin-only ones included, whoever is reading.

**Server messages.** `/announce <message>` → `sendServerAnnouncement` (ack)
→ `socket-handlers/admin/sendServerAnnouncement.ts`, which logs the
announcing admin and `server.emit`s a `serverMessage`
(`SocketEvents/AnnounceServerMessageEvent.ts`: a message from the server
itself, not from anyone's character) to every connected socket, lobby
included, acknowledging how many distinct players were connected
(`server-info/countConnectedPlayers.ts`). The client's
`useHandleChatMessageEvent` (mounted for the whole connection, so lobby
players get it too) stores it as a `server` chat message, and both chat
views show it after `SERVER_MESSAGE_PREFIX` ("[SERVER]", `useChatStore.ts`).
Anything else the server needs to tell every player can reuse the
`serverMessage` event. Tests: common `SocketEvents/ServerAnnouncement.test.ts`,
the `sendServerAnnouncement` block of `setup-connection-handlers.test.ts`,
client `chat-commands.test.ts` and `useChatStore.test.ts`.

Player-targeted commands resolve the target on the main thread
(`WorldManager.findConnectedPlayer`: the requester when omitted, else a
case-insensitive character name — the rest of the line — or a uid, across
every world), then run inside the world worker through
`WorldManager.runAdminPlayerCommand` (request-id round trip →
`GameState/simulation/apply-admin-player-commands.ts` → the tick's
`onAdminPlayerCommandResults` hook, fired after the broadcast → `WorldHandle`
settles the promise, or answers `timed_out` / `world_unavailable`). The loop
answers with failure *codes* (`dead`, `not_spawned`, `inventory_full`, …) and
the controller phrases them.

## The lobby pages, the characters page and the first-join welcome

The lobby pages (`app/(authenticated)/game/(dashboard)/`) share the
`@schemavaults/ui` `DashboardLayout`: `game-dashboard/GameDashboardLayout.tsx`
builds the sidebar from `game-dashboard-sidebar-items.ts` (Lobby, Characters,
Character Editor, Wiki, and an `adminOnly` "Admin" group holding the worlds
page that is left out for non-admins — the layout only colours such a group,
it does not hide it), puts `LeaveServerSidebarFooter` in the footer and the
server chat in the top bar.

- **Lobby** (`lobby/`): server name, the selected character with the "Join
  game" button (`SelectedCharacterCard.tsx`, linking to the characters page
  to change it), the players-online list and the chat panel. On arrival
  `GameLobbyView` waits for `myCharacters` and, per the pure
  `lobby-entry.ts` (`resolveLobbyEntry`), a player who owns **no**
  characters is `router.replace`d to the welcome flow.
- **Characters** (`characters/`, `/game/characters`): `CharacterSelect`
  lists the player's characters with headshots (click a row's button — named
  after the character alone — to select; the selected row gets Edit
  Appearance / Play), `CreateCharacterForm` (from the editor's saved draft),
  `DeleteCharacterButton`, and an empty state pointing at the welcome flow.
  `/game/play` with nothing selected redirects here.
- **First-join welcome** (`game/welcome/`, `/game/welcome`): fullscreen,
  *outside* the dashboard group but under `/game` so the socket survives. A
  pure reducer, `first-join-flow.ts` (`firstJoinFlowReducer`,
  `validateCharacterName` off the shared name schema, `FIRST_JOIN_STEPS`),
  drives three steps: name (`CharacterNameStep`), look
  (`CharacterLookStep`: the editor's `CHARACTER_APPEARANCE_PRESETS` plus a
  re-rollable `randomCharacterAppearance` card, previewed as a large
  headshot) and confirm (`ConfirmCharacterStep` →
  `useCreateFirstCharacter`, which sends `createCharacter`, selects the
  acknowledged character, saves its look as the editor draft and pushes
  `/game/play`; a `characterActionRejected` — the name is taken — dispatches
  `nameRejected`, back to the name step with the reason). A player who
  already has characters can visit it too ("Back to your characters").

### Chat in the lobby

The chat itself is `components/game-server-chat/`: a `GameServerChatPanel`
on the lobby page and inside the top bar's `GameServerChatSheet` (with an
unread badge — `resolveUnreadChatBadgeCount`). The top bar passes the sheet
`chatVisibleOnPage` from `game-dashboard/inline-server-chat-pages.ts`
(`pageShowsServerChatInline(pathname)`, the lobby), so no unread count piles
up while the chat panel is already on screen, and nothing read there carries
over as unread to the other pages. It reads the same
`stores/useChatStore` as the in-game overlay because
`useHandleChatMessageEvent` is mounted for the whole connection
(`GameServerChatWatcher` in the `/game` layout). Typed lines go through
`game/chat/submit-chat-input.ts`, shared with the overlay: commands run from
the lobby (so admins can `/time` or `/weather` before joining), but plain
messages are refused client-side with a hint — the server only relays chat
attributed to a character, i.e. from a socket that has joined a world.

## Worlds page

`queryWorlds` lists every stored world plus a live `WorldManager` snapshot
(loaded? player count?). The client renders it at `/game/worlds`
(`app/(authenticated)/game/(dashboard)/worlds/GameWorldsView.tsx`, a `@schemavaults/ui`
Datatable: id, name, generator, creation time = `time_epoch_ms`, current
in-game clock via the shared `getWorldDaylightCyclePhase` /
`formatDaylightCycleClock`, mob settings, the inventory-on-death rule, friction, atmosphere, dungeon rifts, building, PvP, status, and for a dungeon world its dungeon and progress — `lib/world-dungeon-label.ts`). The dashboard sidebar's
admin-only "Admin" group links it ("Worlds"); everyone else never sees the
link, and the page itself renders the server's refusal.

## Creating a world

The worlds page's **Create world** button opens a dialog
(`worlds/create-world/`) that sends the admin `createWorld` command
(`SocketEvents/CreateWorldRequest.ts`: id, name, terrain generator,
atmosphere, `mob_spawning`, `mob_despawning`, `inventory_on_death`,
`dungeon_portals`, `building`, `pvp`, ground and air friction — a world definition minus what the server owns). The
dialog starts from a **template**: "Standard world" (the server's
`default_*` settings for new worlds) or a copy of one of the hardcoded test
worlds (the fixture's generator and settings, its id suggested — suffixed
`-2`, `-3`, … when taken — and its name). Changing template replaces the
id / name only while they still hold what the dialog filled in. Any setting
can then be changed; the generator select lists the world generators and
then the test world fixtures. The option lists are built from the registries
by the page's server component (`create-world-options.ts`, passed to
`GameWorldsView` as plain data so generator code stays out of the browser
bundle); the form logic is pure (`create-world-form.ts` templates,
`create-world-form-validation.ts` checks against the shared request schema
and flags ids already in the listing). New world ids are limited to letters,
digits, `-` and `_` (`CREATED_WORLD_ID_PATTERN`) so `/world <id>` and
portals can name them; the id also seeds the terrain. `tutorial` is
reserved for the tutorial world (see the `tutorial` skill), which nothing
swaps or portals anyone into.

Server: `socket-handlers/admin/createWorld.ts` → `admin/WorldCreationController.ts`,
which refuses an unregistered generator (`isKnownTerrainGeneratorId` — test
fixture generators count) and an id mid-deletion
(`WorldManager.isClosingWorld`), then inserts the row
(`db/queries/worlds/createWorld.ts`, `ON CONFLICT DO NOTHING` — a taken id
is refused, never overwritten) with its clock starting now. Only the row is
stored: the world boots from it on the first join (`/world <id>`, a portal),
like any unloaded world. Tests: common `SocketEvents/CreateWorld.test.ts`,
server `admin/WorldCreationController.test.ts` and the `createWorld` block
of `setup-connection-handlers.test.ts`, client `create-world-form.test.ts`.

## Deleting a world

`deleteWorld` runs `admin/WorldDeletionController.ts`, in this order:
`WorldManager.closeWorld` silently kicks every player (associations removed,
room left) and tears the worker down *awaiting* its queued writes → the
world row is deleted (`world_terrain` / `world_blocks` cascade) → joins into
that id are refused for the whole deletion. Deleting the **default** world
immediately re-creates it from scratch with the currently configured
`default_terrain_generator` (how production migrates to a new generator).
Only then does each kicked socket get `worldDeleted` with a destination
(`{ kind: "world", world }` into the regenerated default, or `{ kind: "lobby" }`,
including on partial failure). Client: `game/hooks/useHandleWorldDeletedEvent.ts`
clears the world-scoped stores (`game/world-session/clear-world-scoped-stores.ts`
— a regenerated world reuses the id) and either returns to the
lobby with a toast or rejoins in place by bumping `useWorldRejoinStore`'s
generation counter, which keys the play page's provider subtree and remounts
the whole game.

The loading flags live in the `/game` layout and outlive that remount, so the
fresh play page renders once with the old page's flags still all set, before
its own controller exists. `GameLogicProvider` therefore waits for the
controlled player itself, not just the flags (`canRenderGameLogic` in
`lib/GameInitialLoadingState.ts`): `GameControlledPlayerManager` provides the
instance as state (null until created, and again once torn down), so the
loading screen stays up until it exists. Everything under
`GameLogicProvider` — the game logic hooks, the scene, the HUD — may call
`useControlledPlayer()`; anything that can render before then uses
`useOptionalControlledPlayer()` and handles the null.

## Swapping worlds & portals

A swap is never a server-side teleport. `WorldManager.initiateWorldSwap`
records a TTL'd pending destination per uid (consumed exactly once) and
emits `worldSwapped`; the client (`useHandleWorldSwappedEvent.ts`) clears its
world-scoped stores and leaves-and-rejoins in place (the same remount), and
`WorldManager.join` routes that join into the pending destination (falling
back to the default if it is mid-deletion). Everything needing the DB (does
the destination exist? `create` passed?) lives in
`world/WorldSwapController.ts`, shared by the chat command and portal
contacts. The first join into an unknown world id creates its row, like the
default world at boot.

**The world session boundary (`worldJoined`).** The old world keeps
broadcasting to a swapping player — mobs, cracks, chunk payloads answering
a terrain query — until the server handles the `playerLeave` the client's
remount sends, and those arrive *after* the client's `worldSwapped` clear.
Chunk payloads carry no world id and are deduplicated against the chunks
marked loaded, so one stale payload used to leave the old world's terrain,
voxels (drawn, but absent from the server, so walked through) and chunk
marks behind, hiding the destination's blocks for those chunks and mixing
the old terrain into the minimap; leaving to the lobby and rejoining
(another world, or the same one changed meanwhile) leaked the same way,
since nothing is cleared on exit. So `WorldManager.join` emits `worldJoined
{ uid, character_id, world }` to the joining socket right before it enters
the world's rooms: in the socket's ordered stream everything before it is
from elsewhere, everything after from the joined world. The client's
`useHandleWorldJoinedEvent` (mounted beside `useWillToLive`, which sends the
join) calls `game/world-session/begin-world-session.ts`, which first checks
the announcement answers its own join (`isWorldJoinedForPlayer`: the
controlled player's uid *and* character — anything else is logged and
ignored, clearing nothing), then: clear every
world-scoped store (`clear-world-scoped-stores.ts`: terrain + chunk marks,
blocks, cracks, mobs, projectiles, players' movements / states / spawns,
dropped items, inventory, skills, the bow), record the world in
`stores/useJoinedWorldStore.ts` (which `useControlledPlayerWorldId` prefers
over the spawn's world) — and resets the `spawn` / `terrain` loading flags a
stale event may have set, with the `worldView` flag that held the loading
screen over the old world's view (`resetWorldSessionLoadingFlags`; never
`join`, which would re-send the join). Chunk payloads are stored by
`world-session/apply-terrain-chunk-payload.ts`. Anything world-scoped added
to the client belongs in `clearWorldScopedStores`. Tests: server
`world/WorldManager.test.ts` ("world session boundary": the event precedes
the room joins, names the destination or the default fallback, and the old
world's tail all lands before it), common `SocketEvents/SwapWorld.test.ts`,
client `world-session/world-swap.test.ts` (the swap replayed event by event through
the real stores, including the bug without the boundary, the lobby round
trip and the minimap raster) and `clear-world-scoped-stores.test.ts`
(including announcements for another player or character being refused).

PORTAL blocks carry a `portal_destination` world id (on the block, the
`world_blocks` row, `blockPlaced`, chunk payloads). The `portal_block` item
places one; the destination rides on `placeBlock` from
`usePortalDestinationStore`, and the socket layer refuses destinations that
do not exist or name the current world. PORTAL is non-solid: contact means
overlapping its cell. `GameState/simulation/detect-portal-contacts.ts` scans
each tick (two body-height-scaled samples on the player's centre line); the
tick's `onPortalContacts` hook → the worker throttles re-reports (~1/s) →
`portalContacts` message → the swap controller cools down per player, checks
the destination still exists (a dead portal never resurrects a deleted
world) and initiates the same pending swap. Repeats while the client
remounts are absorbed by the already-pending check.

`DUNGEON_PORTAL` is the other portal type (`PORTAL_BLOCK_TYPES`): the rifts
the world opens to dungeons, never placed by players. Its contact may name a
world that does not exist yet (`dungeon_entrance` on the contact — the
`DungeonController` creates the dungeon world first), and a dungeon's exit
rift carries an `arrival_position`: the pending swap keeps it and
`WorldManager.join` passes it on as `WorldJoinRequest.arrival_position`, so
the player lands beside the rift they entered by (dropped if the swap fell
back to another world). See the `dungeons` skill.

Tests: `admin/*.test.ts`, `world/WorldManager.test.ts`,
`world/WorldSwapController.test.ts`, `game-loop/GameTickPortals.test.ts`,
`game-loop/GameTickAdminCommands.test.ts`, common `GameState/PortalContacts.test.ts`
and `AdminPlayerCommands.test.ts`.

## Adding an admin command

1. Request/response types + schema in `SocketEvents/`, signature with `ack` in `ClientToServerEvents.ts`.
2. Add a handler module in `packages/lorahworld-game-server/src/socket-handlers/admin/` built with `createAdminCommandHandler` (it does the ack splitting, auth, schema and `IAdminStore.isAdmin` gating — the module states the request shape, reasons and `run`) and register it in `socket-handlers/registry.ts`; put DB work in an `admin/*Controller.ts`.
3. If the effect lives in a world: add a `TAdminPlayerCommand` variant (`GameState/admin-player-commands.ts`), resolve it in `apply-admin-player-commands.ts` with a failure-code result, and phrase the codes in `AdminPlayerCommandController.ts`.
4. Add the chat command as a module in `game/chat/chat-commands/commands/` (marked `adminOnly: true`, printing the acknowledgement with `reportAcknowledgement`) and register it in `chat-commands/registry.ts`.
