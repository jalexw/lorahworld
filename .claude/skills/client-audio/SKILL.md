---
name: client-audio
description: Lorahworld's synthesized sound — the Web Audio synth recipe format, the sound effect registry, the shared AudioContext graph (effects, ambience and music buses, the under-water low-pass, the master) and its gesture unlock, the player's volume settings (master / music / ambience / effects / mute in the game menu), the adaptive soundtrack (synthesized original themes per place — overworld day and night, the tutorial vale, dungeons, the Demon King's Castle — written in a scale-degree score notation, played by synth instruments over accompaniment patterns, blending from calm through stirring to battle with the danger: hostile monsters near or charging, fights nearby; tempo glides, battle sections, crossfades between places, rests between plays), the ambience soundscape (a looping bed of wind, a peak's whistle, rain, surf, campfire roar, a fountain's babble, cave drone and under-water rumble crossfaded by a pure mixer; occasional birdsong, crickets, campfire crackles and cave drips; thunder following the lightning), the local player's footsteps by surface and the landing thud, how all of it is tested without a DOM, and where each sound is triggered. Use when the user mentions sound, audio, music, the soundtrack, background music, combat or battle music, a theme or tune, an instrument, a sound effect, Web Audio, volume, mute, ambience, ambient sound, the soundscape, wind / rain / surf / birds / crickets / campfire / fountain / cave sounds, thunder, footsteps, playing a sound on an event, or adding a new sound.
---

# Audio (`apps/lorahworld-client/src/game/audio/`)

There are no audio asset files: every sound is a synth recipe or a looping,
filtered noise/oscillator layer (like the animation clips and texture
recipes). Everything is written against a narrow *structural* slice of the
Web Audio API, so bun tests (no DOM) drive it with recording fakes and assert
on the scheduled graph.

## The graph and the one-shot effects

| File | Role |
| --- | --- |
| `SoundEffectDefinition.ts` | Recipe type: tone and noise layers with frequency sweeps and gain envelopes. |
| `sound-effects.ts` | The registry (`SoundEffectId`: `melee_attack`, `cast_spell`, `take_damage`, `healed`, `equip_swap`, `eat_food`, `mine_block`, `bow_draw`, `bow_release`, `level_up`, and the farming sounds `till_soil`, `plant_seed`, `harvest` from `farming-sound-effects.ts`, and the crafting sounds `craft_item`, `brew_potion`, `drink_potion` from `crafting-sound-effects.ts` (played by the crafting dialog and by right click on a potion — see `crafting-and-potions`), and one sound per sword and battleaxe strike — `sword_slash`, `sword_thrust`, `crushing_blow`, `whirlwind`, `axe_cleave`, `reaping_sweep`, `sunder`, `earthshaker` — from `strike-sound-effects.ts`, each timed with `delay_seconds` so its blow lands on its clip's impact keyframe; a barrel over `sword-strike-sound-effects.ts` and `axe-strike-sound-effects.ts`). `sound-effects.test.ts` pins invariants the API enforces at play time (e.g. exponential ramps need positive frequencies) and that every registered effect is a one-shot of at most a second. |
| `scheduleSoundEffect.ts` | Interprets a recipe into a node graph against `ISoundEffectAudioContext` (the one-shot slice); `start_at` schedules it ahead on the context's clock (thunder). |
| `live-audio-api.ts` | The slice the continuous sounds add: `ILiveAudioParam` (`value`, `setTargetAtTime`), `disconnect`, looping sources started at an offset, delays, stereo panners; `ILiveAudioOutput` (the context, the `ambience` / `effects` buses, the `muffle` low-pass, the three noise buffers). A real `AudioContext` satisfies it structurally. |
| `live-audio-test-helpers.ts` | Test-only recording fake of that slice (`createFakeLiveOutput`, `FakeLiveParam.targets()`, `sequenceRandom`). |
| `noise-buffers.ts` | `fillNoiseLoop(color, samples, fade, random)`: seamless white (1 s), pink and brown (5 s) loops — the tail crossfaded into the head so a loop never clicks at the seam; pink/brown normalized, white left at full scale (the one-shot effects are tuned against it). |
| `game-audio-graph.ts` | The lazily created shared `AudioContext`: `effects`, `ambience` and `music` gains (the ambience through `arrival`, a gain held at 0 while a world view waits under the loading screen and swelled up as it opens — `holdAmbienceForArrival` / `swellAmbienceOnArrival` / `releaseAmbienceFromArrival`, the pure ramps in `ambience-arrival.ts`; see `character-and-camera`, "Arriving in a world") → `muffle` (a low-pass, open at `MUFFLE_OPEN_HZ` unless under water) → `master` → destination; the `music` bus goes through its own `music_arrival` gain (held and swelled with the ambience's) straight to the master — never muffled, it is not a sound of the world. Plus the buffers (`audio-buffers.ts`): white noise at once; pink, brown and the music's hall impulse (`music/reverb-impulse.ts`) filled one per idle callback just after, so the creating gesture is not held up ~10–30 ms — the soundscape and the music wait for them. A game view makes it as it mounts under the loading screen (`WorldArrivalDirector` → `prepareGameAudio()`), so the context, the buffers and then the soundscape's bed and the music director built on them are made while the loading screen covers the view — left to the arrival's chime, all of it landed in the first frames of the swoop into the world (see `client-performance`, "Arriving in a world"). It subscribes to `useAudioSettingsStore` and glides the buses to every change (`audio-bus-volumes.ts`: master = `MASTER_HEADROOM` 0.5 × the master setting). |
| `GameAudioPlayer.ts` | The public surface: `playSoundEffect(id)` (effects bus; creates/resumes the context — combat follows clicks), `playSoundRecipe(definition)` (effects bus, **only once running** — never creates the context), `playSoundEffectNow(id)` (effects bus, now or never: wakes the context if the browser lets it but drops the sound rather than leaving it queued on a suspended context to go off late at the first click — for sounds no click caused, like the arrival chime), `getRunningGameAudio()` (the live output for the soundscape, or null before the gesture unlock; one cached object, asked every frame), `getRunningGameMusic()` (the same for the soundtrack, once the hall impulse exists too), `prepareGameAudio()` (makes the graph without waking a suspended context — the game view mounting under the loading screen), `resumeGameAudio`, `isGameAudioRunning`. All safe no-ops without Web Audio (SSR, tests). |
| `../hooks/useGameAudioUnlock.ts` | Resumes the suspended context on the first click / key press (mounted by `GameLogicProvider`). |

## Volume settings

`lib/AudioSettings.ts` (pure: defaults master 1, music 0.7, ambience 0.8,
effects 1, unmuted — an entry stored before the music existed gets its default; `sanitizeAudioSettings`; `volumeToGain` — squared; `resolveAudioBusGains`)
and `game/stores/useAudioSettingsStore.ts` (zustand `persist`, key
`audio-settings`, merged field by field so a corrupt entry falls back). The
game menu's rows are `hud/GameMenuAudioSettings.tsx` (mute checkbox and
a 0–100% slider per `AUDIO_VOLUME_KEYS` entry, mounted by `GameMenuDialog`).
The ambience bus carries the bed, the calls and the thunder; the effects
bus carries every `playSoundEffect` and the footsteps; the music bus the
soundtrack.

## The soundscape (`ambience/`, mounted by `AmbienceAudio.tsx` in `game/scene.tsx`)

`useAmbienceSoundscape.ts` runs on the render loop (default priority, after
`ATMOSPHERE_FRAME_PRIORITY`): nothing until `getRunningGameAudio()` returns
the graph, then `createAmbienceSoundscape` builds the bed once and
`stepAmbienceSoundscape` (`ambience-soundscape.ts`, measured as the
`audio.ambience` span) runs every frame from `atmosphereFrame` (read-only),
the camera as the listener (its right-hand vector for panning) and a world
probe (`terrainWaterSampler`, the nearest campfire via
`selectLoadedCampfireLights`, the nearest fountain via the fountain spray's
`selectLoadedFountainSources`). It allocates nothing per frame beyond the calls
it plays. On unmount the bed fades (`releaseAmbienceBed`), its sources stop
once silent, the muffle reopens and the nodes are disconnected 12 s later
(after any thunder). A Web Audio exception turns the soundscape off, never
the render loop. Until the world's clock is known the bed is held silent
(`ambience-silence.ts`).

| File | Role |
| --- | --- |
| `ambience-mix.ts` (+ `ambience-mix-state.ts`, `ambience-factors.ts`) | **The pure mixer.** `resolveAmbienceMix(inputs, out)` → every layer's gain (and cutoff), the muffle, and each call kind's density in [0, 1]. Inputs: atmosphere, weather, daylight, phase, precipitation, snow, wind speed / gust, sheltered, underwater, near water / water expanse, campfire and fountain proximity, ground and its height, a clock for the surf and the fountain's burble. Factors are tables: `BIRD_HABITAT` / `CRICKET_HABITAT` by `TerrainType`, `BIRD_WEATHER` / `CRICKET_WEATHER`, `peakExposure` (ground height 7→16), `birdsongByTimeOfDay` (dawn chorus, noon lull, silent at night), `cricketsByTimeOfDay`, `surfSwell` (two incommensurate wave trains), `fountainBurble` (three quick incommensurate wobbles). |
| `ambience-bed-layers.ts` | The continuous layers as data (sources, filters, which mix keys steer gain and cutoff, glide time): `wind` (pink, band-pass rising 240→~1000 Hz with speed, louder on peaks and in storms), `whistle` (white, Q 12 band-pass — a thin whistle on peaks even in still air), `rain` (pink, high-pass 350 + low-pass ~4–7 kHz, closed to ~650–900 Hz and quieter when `sheltered` — the patter on a roof; × (1 − snow)), `surf` (brown, low-pass brightening as each wave crashes, louder by open sea), `fire` (brown roar), `fountain` (white and pink noise, high-passed, through a band-pass burbling 1.5–2.5 kHz in level and pitch — `fountain_gain` / `fountain_hz`, quieter under water), `drone` (cavern: beating 55 / 55.4 Hz sines, a triangle, brown breath), `rumble` (under water). |
| `ambience-bed.ts` | Builds the layers silent into the ambience bus (each noise source starting at its own loop offset) and `applyAmbienceMix(bed, mix, now)` — `setTargetAtTime` glides, sent only when the value moved meaningfully (`steer-param.ts`: ~2% of a gain, 1% of a frequency, silence always; never a non-finite value). |
| `ambience-sends.ts` | Built once with the bed: five fixed stereo panners (`AMBIENCE_PAN_POSITIONS`) for the calls and thunder, and the cave echo (dry path + two ping-pong delays through a damping low-pass). |
| `ambient-call-timers.ts` | Per-kind countdowns: exponential gaps around a mean that shortens with the mix's density (`AMBIENT_CALL_MEAN_SECONDS`), floored, one call per frame at most, a hidden tab's long frame clamped. |
| `calls/` | `ambient-calls.ts` (the registry: recipe + placement — `scattered`, `campfire` side, `echo`), `bird-calls.ts` (chirps, trill, two-note whistle — sine sweeps, random every call), `night-and-fire-calls.ts` (cricket chirp: 3–4 pulses at 4.3–5 kHz; campfire crackle: high-passed pops and the odd snap; cave drip: a rising plip into the echo), `call-random.ts`. |
| `thunder/thunder-schedule.ts` | `collectThunderStrikes(tracker, world, now_ms, rate, seed)`: the same deterministic strikes the flash uses (`world/atmosphere/lightning.ts`, rate `look.lightning_per_minute`, seed `world_seed`), handed out once per lightning slot up to the end of the current slot (a shared empty list on other frames), a world swap or clock jump starting afresh. `thunderArrivesIn` (the strike's moment + `getThunderDelayMs`), `thunderNearness`, `thunderPan`. |
| `thunder/thunder-recipes.ts` | Near strikes: a crack (white) then a boom rolling in staggered waves (brown); far ones only a low, slow-swelling, longer rumble. `thunderLoudness(nearness, fade)` — `fade` is the storm easing in/out (`lightning_per_minute / look.lightning_per_minute`, as the flash). |
| `ambience-call-playback.ts` | `playAmbientCall` and `playThunder` (scheduled with `start_at` so it lands exactly its delay after the flash; overdue thunder dropped). |
| `nearby-water.ts` | Throttled (every 0.5 s) water probe: the water under the listener and on rings at 5 / 12 / 24 units → `near` (counting height above it) and `expanse` (mostly the outer rings: a pond barely, a sea shore much). |
| `campfire-proximity.ts` | Nearest campfire distance → loudness (inverse square, 0 past 18 units); `fountainProximity` the same for the nearest fountain (0 past `FOUNTAIN_EARSHOT`, 16). |

## The soundtrack (`music/`, mounted by `GameMusic.tsx` in `game/scene.tsx`)

Original, synthesized and adaptive — no recordings, no borrowed tunes. Each
place has a **theme** (a registry entry in `music/themes/`), and the theme
**blends with the danger** through three tiers: `calm` (travelling),
`stirring` (a monster prowling near; an uncleared dungeon all the time) and
`battle` (a fight within earshot, or a monster charging). The tiers change
the arrangement (drums enter, the parts thicken), the tempo glides toward
the tier's, and `battle` moves the theme into its **battle sections** at the
very next bar (often a darker mode on the same tonic) — leaving them only
once a battle section has played out, as the intensity lets go slowly.

| File | Role |
| --- | --- |
| `music-theory.ts` | MIDI ↔ Hz, the modes (ionian … phrygian dominant), scale degrees → notes. |
| `melody-notation.ts` | The tune score: bars split by `\|`, notes like `5q`, `#4e`, `1'h.`, `3,s`, rests `rq`, holds `-q` (across bar lines), triplets `t`. Degrees of the theme's mode, so a theme changes key by its tonic. |
| `chord-notation.ts` | The chord line: `"1 \| 7 \| 4 5 \| 1"` (chords share a bar evenly), the mode's own triad unless `:M` / `:m` / `:d` / `:s4` / `:s2` / `:7`, flats on the root (`b2:M`, the Neapolitan), slash bass (`1/5`); `resolveChord` → root, tones, bass. |
| `instruments/` | `MusicInstrumentDefinition.ts` (partials with ratio / gain / detune, a struck or held envelope, an opening-and-closing filter, a drum's pitch drop, vibrato, a noise burst — breath, skin, beads); the registry (`melodic-instruments.ts`: harp, lute, flute, ocarina, strings, violins, bowed and pizzicato strings, horn, brass, choir, plucked and bowed basses, bells; `percussion-instruments.ts`: timpani, frame drum, tom, war drum, tabor, shaker, cymbal and its swell); `schedule-music-note.ts` builds one note's nodes (every source stopped once it has died away); `vibrato-curve.ts` (one `setValueCurveAtTime` on `detune` per oscillator; partial detune is folded into the frequency instead). |
| `patterns/` | The accompaniment by name, a bar of chord spans at a time: `arpeggio-patterns.ts` (rolling harp, broken, sparse, a lute's off-beat waltz strums, the fight's ostinatos with a run-up on a section's last bar), `harmony-patterns.ts` (sustain, halves, brass stabs, quaver pulse), `bass-patterns.ts` (roots, root-fifth, waltz, walking, driving quavers, the tonic pedal), `percussion-patterns.ts` (soft pulse, heartbeat, march, battle — timpani tuned to the chord, a crash opening each section, a tom fill and a cymbal swell cresting on the next downbeat —, war drums and war march), `sparkle-patterns.ts` (bells glinting), `voicing.ts`. |
| `themes/` | `MusicThemeDefinition.ts` (tonic, mode, metre, tempo per tier, sections — chords + melody (+ counter), optionally their own mode and metre —, the calm and battle forms, an arrangement per tier, reverb, a rest after N plays) and one file per theme; `resolve-music-theme.ts` parses and checks them (every bar fills its metre). |
| `arrange-music-bar.ts` | One bar → note events (beats from the bar's start, a layer each). |
| `music-sequencer.ts` | Section / bar / form / tempo state; `nextMusicBar` (into battle at the next bar with the tempo jumping, back to calm only at a battle section's end, tempo gliding half the gap a bar, finishing at a section end, resting after the theme's plays). |
| `music-intensity.ts` | The eased intensity (rise ~0.6 s, fall ~6 s) and the tier with hysteresis. |
| `combat-threat.ts` + `fight-memory.ts` | The danger: a fight within `FIGHT_EARSHOT` in the last `FIGHT_MEMORY_MS` (noted by `useHandleCombatEvents` for a blow by or at a hostile mob, or the player hurt by anyone but themselves — not drowning; forgotten on every world session) is 1, a hostile mob charging (inside its aggro reach and closing) 0.85, one prowling within 14 units 0.4. Animals and training dummies never count. |
| `music-setting.ts` | Place → setting → theme (`MUSIC_SETTING_THEMES`): `overworld_day` "Greenwold Morning", `overworld_night` "Lanternlight" (dusk and dawn with a twilight band), `tutorial` "Hearth of the Vale" (from the tutorial status store), `dungeon` "Under the Old Stones" (a dungeon status or a cavern), `demon_castle` "Throne of the Demon King"; each with a base intensity (dungeons stir; a cleared one is calm). |
| `music-performance.ts` | One theme playing: fade gains (dry + into the hall), a gain / panner / hall send per layer (`music-layer-mix.ts`), bars planned `BAR_LOOKAHEAD_SECONDS` ahead on the audio clock and each note built only `NOTE_LOOKAHEAD_SECONDS` before it sounds (late notes dropped; a hidden tab resyncs). A layer the tier stops using fades over a bar; into a fight it is instant. |
| `music-director.ts` | Per frame: setting, intensity, tier; a change of place fades the theme (2.5 s) and starts the next 1.5 s later; day ↔ night finishes the phrase first; a spent calm theme rests (its `rest.seconds`) unless danger stirs; everything through one dry bus and one convolver hall into the music bus. `releaseMusicDirector` / `disconnectMusicDirector` on unmount. |
| `useGameMusic.ts` | The render-loop hook (span `audio.music`): reads the atmosphere frame and stores' `getState()`, scans the mobs every 0.25 s, never re-renders; a Web Audio exception turns the music off, not the render loop. Music that cannot be heard (`isMusicAudible`: the music volume at 0, or everything muted) is not played at all — the director is released and made afresh once it can be heard. `getMusicSnapshot()` is the debug handle's `__lorahworldDebug.getMusic()` (setting, theme, tier, intensity, section and bar, rest) — how a headless drive checks the music follows the place and the danger. |

**Adding a theme:** a file in `themes/` (score the sections — keep every bar
filling its metre, the tune within MIDI 50–91 for its instrument — and an
arrangement per tier), an entry in `themes/registry.ts`, and a setting in
`music-setting.ts` pointing at it. **An instrument:** an entry in
`melodic-instruments.ts` or `percussion-instruments.ts`. **A pattern:** a
function in the right `patterns/` file (its id joins the type). Then run
`bun test apps/lorahworld-client/src/game/audio/music`. To *hear* a change
in an agent session, render it offline in headless Chromium: bundle a small
entry with `bun build --target browser` that builds the director over an
`OfflineAudioContext` (noise loops and the hall filled as the graph does),
steps it with simulated times and threats, renders, and returns a WAV; the
renders also give the peak level to check the mix's headroom.

## Footsteps (`footsteps/`, also from `AmbienceAudio`)

`useFootstepSounds.ts` reads the prediction (`getVelocity`, `isPlayerCrouching`,
`isPlayerSprinting`) each frame once the audio is running and feeds
`footstep-cadence.ts`: the same clip the animation controller picks
(`getDesiredMovementAnimation`) at the same rate (`locomotionPlaybackRate` with
each locomotion clip's own `duration` / `groundSpeed`), a step at phases 0 and
0.5 of the cycle (every locomotion clip plants the left foot at 0), only while
grounded (vertical velocity exactly 0), louder sprinting than jogging than
walking than crouching. Coming down after ≥ 0.12 s in the air faster than
5 units/s is a `land` (impact up to 16 units/s). On an event
`footstep-ground.ts` picks the surface — the solid block under the feet (by
`BlockMaterial`), else the terrain's `TerrainType`
(`footstep-surfaces.ts` maps both: grass, leaves, dirt, sand, snow, gravel,
stone, wood, ice) — and **feet under the water make no step** (the water
effects already play `wade`; `WaterEffects.tsx`), while feet right on the
surface (water walking) get a light `water` slap. `footstep-recipes.ts` builds
a fresh, slightly varied recipe per step (scuff noise, crunch grains, heel
tone) and the landing thud; every step is quieter than `wade`, played through
the effects bus with `playSoundRecipe`.

## Where one-shot effects fire

Sounds are wired at the event sites, matching how the visual effects are poked:

- `game/controls/useCombatControls.ts` plays a strike's sound (`melee_attack` for a plain swing, each sword and battleaxe strike its own — the `sound` of its `game/combat/strike-animations.ts` entry) / `cast_spell` at click time alongside the local one-shot animation.
- `game/hooks/useHandleCombatEvents.ts` plays `take_damage` when an `entityDamaged` event targets the local player (the branch that flashes the vignette), and `healed` (a soft rising chime) when an `entityHealed` event does — a mend, or someone's healing orb landing on them.
- `game/hooks/useHeldItemSwapSound.ts` plays `equip_swap` exactly at the swap handoff (timed from the pure `heldItemSwap.ts` timeline; wired once here rather than in the per-hand animation hook so it never doubles).
- `game/archery/bow-draw-controller.ts` plays `bow_draw` (a creaking stretch) when a bow starts drawing and `bow_release` (a twang and whoosh) when the arrow is loosed; `game/hooks/useHandleSkillEvents.ts` plays `level_up` (a rising arpeggio) when a skill tree gains a level.
- `game/controls/farming-controls.ts` plays `till_soil` (scrapes through the soil), `plant_seed` (soft pats) and `harvest` (a rustle and two bright notes) for the right click's farming actions.
- `game/world/water/WaterEffects.tsx` plays `splash` (a burst and a gulp) when the player plunges into water, `wade` (a soft slosh, quieter than the equip swish) every few steps through it and `swim_stroke` (a slow swish and a drip) with a swimmer's strokes, from the splashes `splashes.ts` reports (recipes in `water-sound-effects.ts`). A swimmer makes no footsteps (`useFootstepSounds` skips them while the prediction swims).
- Fishing (`fishing-sound-effects.ts`): `game/fishing/fishing-controls.ts` plays `fishing_cast` (a swish and the reel's zip) and `fishing_reel` (the ratchet) at the click; `world/fishing/FishingLines.tsx` plays `float_plop` as the local player's float lands; `game/hooks/useHandleFishingEvents.ts` plays `fish_bite` (two tugs and splashes), `fish_caught` (a splash and a rising chime) and `fish_escaped` (a falling sigh) for the local player's line (see the `fishing` skill).
- `game/hooks/useHandleSpellEffectEvents.ts` plays a spell's sound on `spellEffectPlayed` when the local player cast it, was reached by it or stands within earshot (recipes in `spell-sound-effects.ts`: `thunder_crack` — Judradjim —, `flame_roar` — Hellfire —, `vortex_swirl` — Maelstrom, Waldgose —, `ground_rumble` — Earthquake —, `frost_chime` — Frost Nova, Blizzard — and `buff_shimmer` for buffs and auras; the leaping spells' in `spell-leap-sound-effects.ts`: `chain_zap` — Chain Lightning — and `blink_pop` — Blink; the third wave's in `spell-field-sound-effects.ts`: `wave_crash` — Tidal Wave —, `gravity_hum` — Gravity Well —, `star_shower` — Starfall, Hailstorm —, `roots_creak` — Entangling Roots — and `hymn_chord` — Battle Hymn (Dragon's Breath and Wildfire roar like Hellfire, Fissure and Quicksand rumble, Storm Step swirls); the spell visual's style names it, see the `magic` skill).
- `game/hooks/useHandleChatMessageEvent.ts` plays `whisper_received` (two soft bell notes, `social-sound-effects.ts`) when another player's whisper arrives, with `playSoundEffectNow` — it may arrive in the lobby, where no click woke the context.
- `game/world-arrival/WorldArrivalDirector.tsx` plays `world_arrival` (a breath of air under three soft bell notes, `arrival-sound-effects.ts`) as the loading screen fades off a world, with `playSoundEffectNow`.
- `game/controls/useCombatControls.ts` also plays `eat_food` (two soft crunches) when right click eats the equipped food, and `mine_block` (a dull knock) on every swing while the left button is held on a block (`block-mining-controller.ts` paces the swings).

## Adding a sound

- **A one-shot effect:** add the id and recipe to `sound-effects.ts` (keep gains modest relative to the combat sounds — `equip_swap` is deliberately quiet because it plays on every hotbar flick), call `playSoundEffect(id)` at the event site, run `bun test apps/lorahworld-client/src/game/audio`.
- **An ambience layer:** an entry in `AMBIENCE_BED_LAYERS`, its gain (and cutoff) keys on `IAmbienceMix`, the rule in `resolveAmbienceMix`, a test in `ambience-mix.test.ts`.
- **A kind of occasional call:** a recipe in `calls/`, an entry in `AMBIENT_CALLS` and `AMBIENT_CALL_KINDS` (+ its mean / floor gap), its density in the mix.
- **A footstep surface:** an entry in `FOOTSTEP_SURFACE_SOUNDS` and the terrain / material maps (the tests keep every step under `wade`).
- **A sound that repeats while something goes on** (a stroke, a ratchet): list it in `sound-effects.test.ts`'s `REPEATING_WATER_SOUNDS`, which keeps those under the equip swish.
- **Music:** see "The soundtrack" above (a theme, an instrument, a pattern).
- Never reach for `window` in pure code: extend `live-audio-api.ts` and the fake instead.
