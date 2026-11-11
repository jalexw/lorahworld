// registry.ts
//
// Every instrument the soundtrack's themes may score for, by id: the
// pitched ones (`melodic-instruments.ts`) and the drums
// (`percussion-instruments.ts`). A theme naming an instrument that is not
// here does not type-check.

import type { IMusicInstrumentDefinition } from "./MusicInstrumentDefinition";
import { MELODIC_INSTRUMENTS } from "./melodic-instruments";
import { PERCUSSION_INSTRUMENTS } from "./percussion-instruments";

export const MUSIC_INSTRUMENTS = {
  ...MELODIC_INSTRUMENTS,
  ...PERCUSSION_INSTRUMENTS,
} as const satisfies Record<string, IMusicInstrumentDefinition>;

export type MusicInstrumentId = keyof typeof MUSIC_INSTRUMENTS;

export const MUSIC_INSTRUMENT_IDS = Object.keys(MUSIC_INSTRUMENTS) as readonly MusicInstrumentId[];

export function getMusicInstrument(id: MusicInstrumentId): IMusicInstrumentDefinition {
  return MUSIC_INSTRUMENTS[id];
}
