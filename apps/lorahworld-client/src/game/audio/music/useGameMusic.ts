"use client";

// useGameMusic.ts
//
// Runs the soundtrack (`music-director.ts`) on the render loop: nothing
// until the shared audio is running and its hall is made (the gesture
// unlock), then every frame the place is read — the atmosphere frame (the
// world, its clock, its daylight), the tutorial and dungeon panels' stores
// — and the danger: the last fight seen (`fight-memory.ts`) and, a few
// times a second, the hostile monsters round the player (`combat-threat.ts`).
// When the scene unmounts (leaving the game), or the player turns the music
// all the way down or mutes the game, the music fades and its nodes are
// disconnected once it has died away — silent music is not played at all,
// sparing its synths and hall the CPU — and it starts afresh once it can be
// heard again. A browser whose Web Audio throws
// turns the music off rather than the render loop. Reads stores'
// `getState()` and plain module objects only — never re-renders React.

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import useMobsStore from "@/stores/useMobsStore";
import useAudioSettingsStore from "@/stores/useAudioSettingsStore";
import { isMusicAudible } from "@/lib/AudioSettings";
import useDungeonStatusStore from "@/stores/useDungeonStatusStore";
import useTutorialStatusStore from "@/stores/useTutorialStatusStore";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { atmosphereFrame } from "@/game/world/atmosphere/atmosphere-frame-instance";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { getRunningGameMusic } from "../GameAudioPlayer";
import { createHostileScan, resolveMusicThreat, scanHostileMobs } from "./combat-threat";
import { fightDistance, fightMemory } from "./fight-memory";
import {
  createMusicDirector,
  disconnectMusicDirector,
  releaseMusicDirector,
  stepMusicDirector,
  type IMusicDirector,
} from "./music-director";
import type { IMusicWorldContext, MusicSetting } from "./music-setting";
import type { MusicTier } from "./themes/MusicThemeDefinition";

/** How often the monsters round the player are scanned, in seconds. */
const HOSTILE_SCAN_SECONDS = 0.25;

/** Set when the audio graph threw: the music stays off for the session. */
let musicFailed = false;

const context: IMusicWorldContext = {
  in_world: false,
  atmosphere: "overworld",
  daylight: 1,
  in_tutorial: false,
  dungeon_type_id: null,
  dungeon_cleared: false,
};
const hostiles = createHostileScan();
const listener = { x: 0, y: 0, z: 0 };
// The frame's arguments, so the measured step needs no closure per frame
const frameArgs: { director: IMusicDirector | null; threat: number; delta: number } = {
  director: null,
  threat: 0,
  delta: 0,
};

function readContext(): void {
  context.in_world = atmosphereFrame.world !== null && atmosphereFrame.has_world_clock;
  context.atmosphere = atmosphereFrame.atmosphere;
  context.daylight = atmosphereFrame.daylight;
  context.in_tutorial = useTutorialStatusStore.getState().status !== null;
  const dungeon = useDungeonStatusStore.getState().status;
  context.dungeon_type_id = dungeon?.dungeon_type_id ?? null;
  context.dungeon_cleared = dungeon?.cleared ?? false;
}

function stepMeasured(): void {
  const director = frameArgs.director;
  if (director) {
    stepMusicDirector(director, context, frameArgs.threat, frameArgs.delta, director.output.context.currentTime, Math.random);
  }
}

/** What the music is doing, for tooling (the debug handle's `getMusic`). */
export interface IMusicSnapshot {
  setting: MusicSetting | null;
  theme: string | null;
  tier: MusicTier;
  intensity: number;
  /** The section and bar planned last, and whether it is a battle section. */
  section: string | null;
  bar: number;
  battle: boolean;
  /** Seconds left of a rest between plays, or 0. */
  resting_seconds: number;
}

/** The music's state now, or null before it has started (no audio yet) or after the scene unmounted. */
export function getMusicSnapshot(): IMusicSnapshot | null {
  const director = frameArgs.director;
  if (!director) {
    return null;
  }
  const performance = director.current?.performance ?? null;
  const sequencer = performance?.sequencer ?? null;
  const form = sequencer ? (sequencer.form === "battle" ? performance!.theme.definition.battle_form : performance!.theme.definition.calm_form) : null;
  const now: number = director.output.context.currentTime;
  return {
    setting: director.setting,
    theme: performance?.theme.id ?? null,
    tier: director.tier,
    intensity: director.intensity,
    section: form && sequencer ? (form[sequencer.form_index] ?? null) : null,
    bar: sequencer?.bar_in_section ?? 0,
    battle: sequencer?.form === "battle",
    resting_seconds: director.resting_until === null ? 0 : Math.max(0, director.resting_until - now),
  };
}

function failMusic(error: unknown): void {
  musicFailed = true;
  console.warn("The music is off: the browser's audio refused it.", error);
}

/** Fade the director out and disconnect its nodes once it has died away. */
function letGo(director: IMusicDirector): void {
  try {
    const seconds: number = releaseMusicDirector(director, director.output.context.currentTime);
    setTimeout(() => disconnectMusicDirector(director), seconds * 1000);
  } catch (error) {
    failMusic(error);
  }
}

export default function useGameMusic(): void {
  const physicsEngine = usePhysicsEngine();
  const uid: string = useActiveUserUid();
  const directorRef = useRef<IMusicDirector | null>(null);
  const scanTimerRef = useRef<number>(0);

  useEffect(
    () => (): void => {
      const director = directorRef.current;
      directorRef.current = null;
      frameArgs.director = null;
      if (director) {
        letGo(director);
      }
    },
    [],
  );

  useFrame(({ camera }, delta) => {
    if (!isMusicAudible(useAudioSettingsStore.getState())) {
      if (directorRef.current) {
        letGo(directorRef.current);
        directorRef.current = null;
        frameArgs.director = null;
      }
      return;
    }
    const output = musicFailed ? null : getRunningGameMusic();
    if (!output) {
      return;
    }
    let director = directorRef.current;
    if (!director || director.output.context !== output.context) {
      try {
        director = createMusicDirector(output);
      } catch (error) {
        failMusic(error);
        return;
      }
      directorRef.current = director;
    }
    if (physicsEngine.hasPlayer(uid)) {
      [listener.x, listener.y, listener.z] = physicsEngine.getPosition(uid);
    } else {
      listener.x = camera.position.x;
      listener.y = camera.position.y;
      listener.z = camera.position.z;
    }
    scanTimerRef.current -= delta;
    if (scanTimerRef.current <= 0) {
      scanTimerRef.current = HOSTILE_SCAN_SECONDS;
      scanHostileMobs(Object.values(useMobsStore.getState().mobs), listener.x, listener.z, hostiles);
    }
    readContext();
    frameArgs.threat = resolveMusicThreat({
      now_ms: performance.now(),
      last_fight_at_ms: fightMemory.at_ms,
      last_fight_distance: fightDistance(listener.x, listener.y, listener.z),
      hostiles,
    });
    frameArgs.director = director;
    frameArgs.delta = delta;
    try {
      measurePerf("audio.music", stepMeasured);
    } catch (error) {
      failMusic(error);
    }
  });
}
