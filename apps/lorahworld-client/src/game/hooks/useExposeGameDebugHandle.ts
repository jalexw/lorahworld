"use client";

import { useEffect } from "react";
import type { ServerNpcState } from "@lorahworld/common/Npcs";
import useNpcsStore from "@/stores/useNpcsStore";
import useQuestLogStore from "@/stores/useQuestLogStore";
import useNpcDialogStore from "@/stores/useNpcDialogStore";
import { findAimedNpc } from "@/game/npcs/npc-controls";
import useDebug from "@/hooks/useDebug";
import useInsecureDevUidAuthIsAllowed from "@/hooks/useInsecureDevUidAuthIsAllowed";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import useMobsStore from "@/stores/useMobsStore";
import useTerrainStore from "@/stores/useTerrainStore";
import useRenderDistanceStore from "@/stores/useRenderDistanceStore";
import useGameServerConfigStore from "@/hooks/useGameServerConfigStore";
import { effectiveRenderDistance } from "@/lib/RenderDistance";
import { chunkIdFromPair } from "@/lib/ChunkStreaming";
import ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useCameraViewModeStore from "@/stores/useCameraViewModeStore";
import useGamepadStore from "@/stores/useGamepadStore";
import type { GamepadFamily } from "@/game/controls/gamepad/gamepad-family";
import type { IGamepadMovementInput } from "@/game/controls/movement-intent";
import { CAMERA_PITCH_LIMITS } from "@/lib/CameraSettings";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import useWorldAtmosphereStore, {
  type WorldAtmosphereSnapshot,
} from "@/stores/useWorldAtmosphereStore";
import type {
  SetMobSpawningResponse,
  SetTimeResponse,
  SetWeatherResponse,
} from "@lorahworld/common/SocketEvents";
import type { WeatherCondition } from "@lorahworld/common/Atmosphere";
import type {
  MobSpawningSetting,
  WorldId,
} from "@lorahworld/common/WorldDefinition";
import {
  getPerformanceReport,
  resetFrameProfiler,
} from "@/game/perf/frame-profiler-instance";
import type { IPerformanceReport } from "@/game/perf/performance-report";
import usePerfOverlayStore from "@/stores/usePerfOverlayStore";
import useWorldArrivalStore from "@/stores/useWorldArrivalStore";
import { getMusicSnapshot, type IMusicSnapshot } from "@/game/audio/music/useGameMusic";

/**
 * How long the debug handle's admin commands wait for the server's
 * acknowledgement. Generous on purpose: the ack callback runs on the page's
 * main thread, which a software-rendered game loop (CI runners have no GPU)
 * can starve for seconds at a time, so a short timeout would race the frame
 * loop rather than the server.
 */
const DEBUG_ADMIN_COMMAND_TIMEOUT_MS = 30_000 as const satisfies number;

/**
 * How much of the terrain within the controlled player's render distance the
 * client currently holds — what tooling polls to know a scene has finished
 * streaming in before it is screenshotted.
 */
export interface ITerrainStreamingSnapshot {
  /** The render distance in effect (the setting clamped to the server's cap). */
  render_distance: number;
  /** Chunks within that distance of the player's chunk whose payload has been applied. */
  loaded_chunks: number;
  /** Chunks within that distance still missing; 0 once the view has fully streamed in. */
  missing_chunks: number;
}

/**
 * A small scripting surface for tooling that drives the game from outside
 * React — the PR screenshot bot uses it to aim one player's camera at
 * another before capturing the multiplayer shot, to pin the weather, to set
 * the time of day for the night sky, to clear the world of mobs, and to wait
 * for terrain to finish streaming.
 */
export interface ILorahworldGameDebugHandle {
  /** The uid of the player this client controls. */
  uid: string;
  /**
   * The latest server-broadcast position (feet, world units) per player uid —
   * the controlled player included.
   */
  getPlayerPositions: () => Record<string, [number, number, number]>;
  /**
   * Point the mouse-look camera. Yaw in radians where 0 faces +z and the
   * forward vector is (sin yaw, 0, cos yaw); optional pitch in radians
   * (positive looks up), applied to both view modes clamped to each mode's
   * limits.
   */
  setCameraOrientation: (yaw: number, pitch?: number) => void;
  /**
   * Where the camera is pointed: the shared yaw and the active view mode's
   * pitch, in the same convention — what a scripted look (a mouse move, a
   * finger dragged across the canvas) is checked against.
   */
  getCameraOrientation: () => { yaw: number; pitch: number };
  /**
   * The gamepad as the game sees it: whether a standard-mapped pad is
   * connected, whether it is the input in use (it engages the aim), whose
   * button names it shows, and what it holds for the movement intent.
   */
  getGamepad: () => {
    connected: boolean;
    active: boolean;
    family: GamepadFamily;
    movement: IGamepadMovementInput;
  };
  /** The NPCs standing in the world, as the server announced them (see @lorahworld/common/Npcs). */
  getNpcs: () => ServerNpcState[];
  /** The NPC the crosshair rests on within talking reach (what a right click talks to), or null. */
  getAimedNpcId: () => string | null;
  /** The conversation shown in the dialog panel (the NPC and node), or null while none is. */
  getNpcDialog: () => { npc_id: string; node_id: string; choices: number[] } | null;
  /** The local player's quest log as the server last announced it (see @lorahworld/common/Quests). */
  getQuestLog: () => { active: { quest_id: string; progress: number }[]; completed: string[] };
  /**
   * The current world's atmosphere type and live weather as last announced
   * by the server, or null before the first timeSync. Polling this is how
   * tooling knows a requested weather change has actually reached the
   * client (the acknowledgement only says the server accepted it).
   */
  getWorldWeather: () => WorldAtmosphereSnapshot | null;
  /**
   * Run the admin `setWeather` command over this client's socket (the
   * server refuses it unless the controlled player is an admin — the PR
   * screenshot bot's uid is seeded into ADMIN_UIDS). Resolves with the
   * server's acknowledgement, so a caller can wait for the switch before
   * shooting; the weather then eases in over the next couple of seconds.
   */
  setWeather: (
    weather: WeatherCondition,
    world?: WorldId,
  ) => Promise<SetWeatherResponse>;
  /**
   * Run the admin `setTime` command over this client's socket (admins only,
   * like setWeather): set the time of day (0 sunrise, 0.25 noon, 0.5 sunset,
   * 0.75 midnight) in the named world, or every world. The clock keeps
   * running from there, and the next timeSync carries the new time.
   */
  setTime: (daylight_cycle: number, world?: WorldId) => Promise<SetTimeResponse>;
  /**
   * The latest server-broadcast position (world units) per mob id in the
   * current world — empty once an admin has turned the world no-mobs and
   * the resulting despawns have reached the client (a peaceful world keeps
   * its animals).
   */
  getMobPositions: () => Record<string, [number, number, number]>;
  /**
   * Run the admin `setMobSpawning` command over this client's socket
   * (admins only, like setWeather). `no-mobs` stops spawning and clears
   * every mob in the world on the server's next tick (`peaceful` only the
   * monsters); poll {@link getMobPositions} to see the despawns land.
   */
  setMobSpawning: (
    mob_spawning: MobSpawningSetting,
    world?: WorldId,
  ) => Promise<SetMobSpawningResponse>;
  /**
   * How much of the terrain around the controlled player is loaded, or null
   * before the player's position is known. `missing_chunks` reaching 0 is
   * the signal that the view has fully streamed in.
   */
  getTerrainStreaming: () => ITerrainStreamingSnapshot | null;
  /**
   * The frame profiler's report: frame-time percentiles, every recent
   * dropped frame with what ran while it was on screen, the heaviest
   * measured work since the last reset, and renderer / scene / world
   * context (see game/perf). JSON-serializable; NaN marks unmeasured values.
   */
  getPerformanceReport: () => IPerformanceReport;
  /** Clear the profiler's history, e.g. right before a scripted scenario. */
  resetPerformanceStats: () => void;
  /** Show or hide the performance overlay (it also enables GPU timer queries). */
  setPerformanceOverlayOpen: (open: boolean) => void;
  /**
   * Hold the arrival into the world (the camera's swoop, the mist, the
   * iris, the HUD held back — see `world-arrival/`) at `seconds` in, replaying
   * it if it is over, so a slow software-rendered page can be shot at a
   * moment of it; null lets it end.
   */
  pinWorldArrival: (seconds: number | null) => void;
  /**
   * What the soundtrack is doing (`game/audio/music/`): the place's setting
   * and theme, the tier and intensity the danger has it at, the section and
   * bar it last planned, and any rest — or null before the audio is
   * running (it waits for a click or key press).
   */
  getMusic: () => IMusicSnapshot | null;
}

declare global {
  interface Window {
    __lorahworldDebug?: ILorahworldGameDebugHandle;
  }
}

function clampPitch(pitch: number, mode: keyof typeof CAMERA_PITCH_LIMITS): number {
  const limits = CAMERA_PITCH_LIMITS[mode];
  return Math.min(limits.maxRadians, Math.max(limits.minRadians, pitch));
}

/**
 * Exposes {@link ILorahworldGameDebugHandle} on `window.__lorahworldDebug`
 * while the game is mounted — only when debug mode is enabled (the connect
 * form's Advanced Settings) or the client is built for insecure dev uid auth
 * (local dev / CI stacks, where the PR screenshot bot runs). Production
 * builds with neither flag never expose it.
 */
export default function useExposeGameDebugHandle(): void {
  const debug: boolean = useDebug();
  const insecureDevMode: boolean = useInsecureDevUidAuthIsAllowed();
  const uid: string = useActiveUserUid();
  const connectionRef = useGameServerConnectionRef();

  useEffect(() => {
    if (!debug && !insecureDevMode) {
      return;
    }
    if (typeof window === "undefined") {
      return;
    }

    const handle: ILorahworldGameDebugHandle = {
      uid,
      getNpcs: (): ServerNpcState[] => Object.values(useNpcsStore.getState().npcs).map((npc) => ({ ...npc })),
      getAimedNpcId: (): string | null => findAimedNpc(uid)?.npc_id ?? null,
      getNpcDialog: () => {
        const shown = useNpcDialogStore.getState().shown;
        return shown ? { npc_id: shown.npc_id, node_id: shown.node_id, choices: [...shown.choices] } : null;
      },
      getQuestLog: () => {
        const { log } = useQuestLogStore.getState();
        return { active: log.active.map((entry) => ({ ...entry })), completed: [...log.completed] };
      },
      getPlayerPositions: (): Record<string, [number, number, number]> => {
        const { player_positions } = usePlayerMovementsStore.getState();
        const positions: Record<string, [number, number, number]> = {};
        for (const [playerUid, movement] of Object.entries(player_positions)) {
          positions[playerUid] = [...movement.position];
        }
        return positions;
      },
      setCameraOrientation: (yaw: number, pitch?: number): void => {
        useCameraOrientationStore.setState((state) => ({
          yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)),
          pitchByMode:
            typeof pitch === "number"
              ? {
                  first_person: clampPitch(pitch, "first_person"),
                  third_person: clampPitch(pitch, "third_person"),
                }
              : state.pitchByMode,
        }));
      },
      getCameraOrientation: (): { yaw: number; pitch: number } => {
        const { yaw, pitchByMode } = useCameraOrientationStore.getState();
        return { yaw, pitch: pitchByMode[useCameraViewModeStore.getState().mode] };
      },
      getGamepad: () => {
        const { connected, active, family, movement } = useGamepadStore.getState();
        return {
          connected,
          active,
          family,
          movement: { ...movement, stick: movement.stick ? { ...movement.stick } : null },
        };
      },
      getWorldWeather: (): WorldAtmosphereSnapshot | null =>
        useWorldAtmosphereStore.getState().current,
      getMobPositions: (): Record<string, [number, number, number]> => {
        const { mobs } = useMobsStore.getState();
        const positions: Record<string, [number, number, number]> = {};
        for (const [mob_id, mob] of Object.entries(mobs)) {
          positions[mob_id] = [...mob.position];
        }
        return positions;
      },
      setMobSpawning: (
        mob_spawning: MobSpawningSetting,
        world?: WorldId,
      ): Promise<SetMobSpawningResponse> => {
        const connection = connectionRef.current;
        if (!connection) {
          return Promise.reject(
            new Error("Game server connection is not ready!"),
          );
        }
        return connection.setMobSpawning(
          mob_spawning,
          world,
          DEBUG_ADMIN_COMMAND_TIMEOUT_MS,
        );
      },
      getTerrainStreaming: (): ITerrainStreamingSnapshot | null => {
        const movement = usePlayerMovementsStore.getState().player_positions[uid];
        if (!movement) {
          return null;
        }
        const render_distance: number = effectiveRenderDistance(
          useRenderDistanceStore.getState().renderDistance,
          useGameServerConfigStore.getState().gameConfig
            ?.client_max_render_distance,
        );
        const chunk = ChunkCoordinates.fromWorldPositionTuple(
          movement.position,
          useGameServerConfigStore.getState().gameConfig?.chunk_size ??
            DefaultChunkSize,
        );
        const { loaded_chunks } = useTerrainStore.getState();
        let loaded = 0;
        let missing = 0;
        for (let x = chunk.x - render_distance; x <= chunk.x + render_distance; x++) {
          for (let y = chunk.y - render_distance; y <= chunk.y + render_distance; y++) {
            if (loaded_chunks[chunkIdFromPair(x, y)]) {
              loaded += 1;
            } else {
              missing += 1;
            }
          }
        }
        return {
          render_distance,
          loaded_chunks: loaded,
          missing_chunks: missing,
        };
      },
      getPerformanceReport,
      resetPerformanceStats: resetFrameProfiler,
      setPerformanceOverlayOpen: (open: boolean): void =>
        usePerfOverlayStore.getState().setOpen(open),
      pinWorldArrival: (seconds: number | null): void =>
        useWorldArrivalStore.getState().pin(seconds),
      getMusic: getMusicSnapshot,
      setWeather: (
        weather: WeatherCondition,
        world?: WorldId,
      ): Promise<SetWeatherResponse> => {
        const connection = connectionRef.current;
        if (!connection) {
          return Promise.reject(
            new Error("Game server connection is not ready!"),
          );
        }
        return connection.setWeather(
          weather,
          world,
          DEBUG_ADMIN_COMMAND_TIMEOUT_MS,
        );
      },
      setTime: (
        daylight_cycle: number,
        world?: WorldId,
      ): Promise<SetTimeResponse> => {
        const connection = connectionRef.current;
        if (!connection) {
          return Promise.reject(
            new Error("Game server connection is not ready!"),
          );
        }
        return connection.setTime(
          daylight_cycle,
          world,
          DEBUG_ADMIN_COMMAND_TIMEOUT_MS,
        );
      },
    };

    window.__lorahworldDebug = handle;
    return (): void => {
      if (window.__lorahworldDebug === handle) {
        delete window.__lorahworldDebug;
      }
    };
  }, [debug, insecureDevMode, uid, connectionRef]);
}
