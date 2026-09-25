"use client";

import type { ReactElement, ReactNode } from "react";
import type { IFrameProfilerSnapshot } from "@/game/perf/performance-report";
import type {
  IRendererPerfContext,
  IScenePerfContext,
} from "@/game/perf/renderer-perf-context";
import type { IWorldPerfContext } from "@/game/perf/world-perf-context";
import {
  describeLongFrame,
  describeLongTask,
  formatAgo,
  formatCount,
  formatMs,
  formatSpanStat,
} from "./perf-overlay-format";

function Row({ children }: { children: ReactNode }): ReactElement {
  return <p className="leading-snug">{children}</p>;
}

function Heading({ children }: { children: ReactNode }): ReactElement {
  return <p className="mt-1.5 font-semibold text-white/60">{children}</p>;
}

/** Per-frame costs averaged over the last second, and what the renderer holds. */
export function FrameCostSection({ snapshot }: { snapshot: IFrameProfilerSnapshot }): ReactElement {
  const w = snapshot.window;
  const renderer = snapshot.context.renderer as IRendererPerfContext | undefined;
  const scene = snapshot.context.scene as IScenePerfContext | undefined;
  const world = snapshot.context.world as IWorldPerfContext | undefined;
  const lights = scene
    ? Object.entries(scene.lights)
        .map(([type, n]) => `${n} ${type.replace(/Light$/, "")}`)
        .join(", ")
    : "–";
  return (
    <>
      <Row>
        CPU frame {formatMs(w?.avg_frame_callbacks_ms)} · render {formatMs(w?.avg_render_ms)} · GPU{" "}
        {renderer?.gpu_timer_queries === false ? "n/a" : formatMs(w?.avg_gpu_ms)} ms
      </Row>
      <Row>
        {formatCount(w?.avg_draw_calls)} draws · {formatCount(w?.avg_triangles)} tris ·{" "}
        {renderer?.programs ?? "–"} programs (+{w?.programs_compiled ?? 0}/s) ·{" "}
        {renderer?.geometries ?? "–"} geoms · {renderer?.textures ?? "–"} tex
      </Row>
      <Row>
        scene {formatCount(scene?.objects)} objects · {formatCount(scene?.meshes)} meshes ·{" "}
        {scene?.instanced_meshes ?? "–"} instanced ({formatCount(scene?.instances)}) ·{" "}
        {scene?.frame_subscribers ?? "–"} useFrame · lights {lights}
      </Row>
      <Row>
        world r{world?.render_distance ?? "–"} · {formatCount(world?.loaded_chunks)} chunks ·{" "}
        {formatCount(world?.terrain_pieces)} terrain · {formatCount(world?.blocks)} blocks ·{" "}
        {world?.players ?? "–"} players · {world?.mobs ?? "–"} mobs
      </Row>
      {renderer && (
        <Row>
          <span className="text-white/50">
            {renderer.gpu} · {renderer.drawing_buffer.join("×")} @{renderer.pixel_ratio}x
          </span>
        </Row>
      )}
    </>
  );
}

/** The heaviest measured work and busiest events over the last second. */
export function LastSecondSection({ snapshot }: { snapshot: IFrameProfilerSnapshot }): ReactElement {
  const spans = snapshot.window?.spans.slice(0, 6) ?? [];
  const events = snapshot.window?.events.slice(0, 5) ?? [];
  return (
    <>
      <Heading>Last second — measured work</Heading>
      {spans.length === 0 ? <Row>–</Row> : spans.map((span) => <Row key={span.label}>{formatSpanStat(span)}</Row>)}
      {events.length > 0 && (
        <Row>
          <span className="text-white/60">
            {events.map((event) => `${event.label} ${event.count}/s`).join(" · ")}
          </span>
        </Row>
      )}
    </>
  );
}

/** The most recent dropped frames and what ran while they were on screen. */
export function DroppedFramesSection({
  snapshot,
  now,
}: {
  snapshot: IFrameProfilerSnapshot;
  now: number;
}): ReactElement {
  return (
    <>
      <Heading>
        Dropped frames: {snapshot.long_frames_total} (&gt; {formatMs(snapshot.long_frame_threshold_ms)} ms)
      </Heading>
      {snapshot.long_frames.length === 0 && <Row>none yet</Row>}
      {snapshot.long_frames.map((record) => (
        <div key={record.frame} className="border-l-2 border-red-400/70 pl-1.5 mt-0.5">
          <Row>
            <span className="font-semibold text-red-300">{formatMs(record.interval_ms)} ms</span>{" "}
            <span className="text-white/50">{formatAgo(record.start_ms, now)}</span> —{" "}
            {describeLongFrame(record).join(" · ")}
          </Row>
          {record.long_tasks.slice(0, 2).map((task) => (
            <Row key={`${task.kind}@${task.start_ms}`}>
              <span className="text-white/60">{describeLongTask(task)}</span>
            </Row>
          ))}
        </div>
      ))}
    </>
  );
}
