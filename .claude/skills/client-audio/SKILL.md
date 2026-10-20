---
name: client-audio
description: Lorahworld's synthesized sound effects — the Web Audio synth recipe format, the sound effect registry, the shared AudioContext player and gesture unlock, how recipes are tested without a DOM, and where each sound is triggered. Use when the user mentions sound, audio, a sound effect, Web Audio, playing a sound on an event, or adding a new sound.
---

# Audio (`apps/lorahworld-client/src/game/audio/`)

There are no audio asset files: every effect is a hand-authored synth recipe
(like the animation clips and texture recipes).

| File | Role |
| --- | --- |
| `SoundEffectDefinition.ts` | Recipe type: tone and noise layers with frequency sweeps and gain envelopes. |
| `sound-effects.ts` | The registry (`SoundEffectId`: `melee_attack`, `cast_spell`, `take_damage`, `healed`, `equip_swap`, `eat_food`, `mine_block`, `bow_draw`, `bow_release`, `level_up`, and the farming sounds `till_soil`, `plant_seed`, `harvest` from `farming-sound-effects.ts`, and one sound per sword and battleaxe strike — `sword_slash`, `sword_thrust`, `crushing_blow`, `whirlwind`, `axe_cleave`, `reaping_sweep`, `sunder`, `earthshaker` — from `strike-sound-effects.ts`, each timed with `delay_seconds` so its blow lands on its clip's impact keyframe; a barrel over `sword-strike-sound-effects.ts` and `axe-strike-sound-effects.ts`). `sound-effects.test.ts` pins invariants the API enforces at play time (e.g. exponential ramps need positive frequencies). |
| `scheduleSoundEffect.ts` | Interprets a recipe into a node graph against a narrow structural slice of the Web Audio API, so tests drive it with a recording fake context (bun tests have no DOM) and assert on the scheduled graph. |
| `GameAudioPlayer.ts` | Lazily created shared `AudioContext`, master gain, and the looping white-noise buffer. `playSoundEffect(id)` is the whole public surface — a safe no-op without audio output (SSR). |
| `../hooks/useGameAudioUnlock.ts` | Resumes the suspended context on the first click / key press (mounted by `GameLogicProvider`). |

## Where sounds fire

Sounds are wired at the event sites, matching how the visual effects are poked:

- `game/controls/useCombatControls.ts` plays a strike's sound (`melee_attack` for a plain swing, each sword and battleaxe strike its own — the `sound` of its `game/combat/strike-animations.ts` entry) / `cast_spell` at click time alongside the local one-shot animation.
- `game/hooks/useHandleCombatEvents.ts` plays `take_damage` when an `entityDamaged` event targets the local player (the branch that flashes the vignette), and `healed` (a soft rising chime) when an `entityHealed` event does — a mend, or someone's healing orb landing on them.
- `game/hooks/useHeldItemSwapSound.ts` plays `equip_swap` exactly at the swap handoff (timed from the pure `heldItemSwap.ts` timeline; wired once here rather than in the per-hand animation hook so it never doubles).
- `game/archery/bow-draw-controller.ts` plays `bow_draw` (a creaking stretch) when a bow starts drawing and `bow_release` (a twang and whoosh) when the arrow is loosed; `game/hooks/useHandleSkillEvents.ts` plays `level_up` (a rising arpeggio) when a skill tree gains a level.
- `game/controls/farming-controls.ts` plays `till_soil` (scrapes through the soil), `plant_seed` (soft pats) and `harvest` (a rustle and two bright notes) for the right click's farming actions.
- `game/world/water/WaterEffects.tsx` plays `splash` (a burst and a gulp) when the player plunges into water and `wade` (a soft slosh, quieter than the equip swish) every few steps through it, from the splashes `splashes.ts` reports (recipes in `water-sound-effects.ts`).
- `game/hooks/useHandleSpellEffectEvents.ts` plays a spell's sound on `spellEffectPlayed` when the local player cast it, was reached by it or stands within earshot (recipes in `spell-sound-effects.ts`: `thunder_crack` — Judradjim —, `flame_roar` — Hellfire —, `vortex_swirl` — Maelstrom, Waldgose —, `ground_rumble` — Earthquake —, `frost_chime` — Frost Nova, Blizzard — and `buff_shimmer` for buffs and auras; the leaping spells' in `spell-leap-sound-effects.ts`: `chain_zap` — Chain Lightning — and `blink_pop` — Blink; the spell visual's style names it, see the `magic` skill).
- `game/controls/useCombatControls.ts` also plays `eat_food` (two soft crunches) when right click eats the equipped food, and `mine_block` (a dull knock) on every swing while the left button is held on a block (`block-mining-controller.ts` paces the swings).

## Adding a sound

1. Add the id and recipe to `sound-effects.ts`; keep gains modest relative to the combat sounds (`equip_swap` is deliberately quiet because it plays on every hotbar flick).
2. Call `playSoundEffect(id)` at the event site — a client-local trigger for the player's own actions, or the event handler for server-confirmed ones.
3. Run `bun test apps/lorahworld-client/src/game/audio`.
