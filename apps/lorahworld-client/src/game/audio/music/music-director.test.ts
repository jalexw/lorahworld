import { describe, expect, test } from "bun:test";
import {
  createFakeMusicOutput,
  sequenceRandom,
  type FakeLiveConvolver,
  type FakeLiveGain,
  type FakeLiveSource,
  type IFakeMusicOutput,
} from "../live-audio-test-helpers";
import {
  createMusicDirector,
  disconnectMusicDirector,
  PLACE_START_DELAY_SECONDS,
  releaseMusicDirector,
  stepMusicDirector,
  type IMusicDirector,
} from "./music-director";
import { LATE_NOTE_SECONDS } from "./music-performance";
import type { IMusicWorldContext } from "./music-setting";

const DAY: IMusicWorldContext = {
  in_world: true,
  atmosphere: "overworld",
  daylight: 1,
  in_tutorial: false,
  dungeon_type_id: null,
  dungeon_cleared: false,
};
const NIGHT: IMusicWorldContext = { ...DAY, daylight: 0 };
const DUNGEON: IMusicWorldContext = { ...DAY, atmosphere: "cavern", dungeon_type_id: "catacombs" };
const FRAME = 1 / 20;

function setup(): { output: IFakeMusicOutput; director: IMusicDirector; run: (context: IMusicWorldContext, seconds: number, threat?: number) => void } {
  const output = createFakeMusicOutput();
  const director = createMusicDirector(output);
  const random = sequenceRandom();
  const run = (context: IMusicWorldContext, seconds: number, threat: number = 0): void => {
    for (let t = 0; t < seconds; t += FRAME) {
      output.context.currentTime += FRAME;
      stepMusicDirector(director, context, threat, FRAME, output.context.currentTime, random);
    }
  };
  return { output, director, run };
}

/** The fake behind a node the director made (the fake output makes only fakes). */
function fake(node: unknown): FakeLiveGain {
  return node as FakeLiveGain;
}

function themeOf(director: IMusicDirector): string | null {
  return director.current?.performance.theme.id ?? null;
}

describe("the music director", () => {
  test("plays every theme through one dry bus and one shared hall into the music bus", () => {
    const { output, director } = setup();
    expect(fake(director.dry).connected_to).toEqual([output.music]);
    expect(fake(director.hall_return).connected_to).toEqual([output.music]);
    const [hall] = output.context.all<FakeLiveConvolver>("convolver");
    expect(hall!.buffer).toBe(output.reverb);
  });

  test("plays the place's theme, building each note just before it sounds", () => {
    const { output, director, run } = setup();
    let built_late: boolean = false;
    const random = sequenceRandom();
    for (let t = 0; t < 4; t += FRAME) {
      output.context.currentTime += FRAME;
      const before: number = output.context.nodes.length;
      stepMusicDirector(director, DAY, 0, FRAME, output.context.currentTime, random);
      for (const node of output.context.nodes.slice(before)) {
        const started = (node as FakeLiveSource).started_at;
        if (typeof started === "number" && started < output.context.currentTime - LATE_NOTE_SECONDS) {
          built_late = true;
        }
      }
    }
    expect(themeOf(director)).toBe("greenwold_morning");
    expect(director.tier).toBe("calm");
    expect(output.context.all("oscillator").length).toBeGreaterThan(10);
    expect(built_late).toBe(false);
    run(DAY, 1);
  });

  test("a fight turns the theme to its battle sections within a bar or two, and it calms after", () => {
    const { director, run } = setup();
    run(DAY, 3);
    run(DAY, 3, 1);
    expect(director.tier).toBe("battle");
    expect(director.current!.performance.sequencer.form).toBe("battle");
    expect(themeOf(director)).toBe("greenwold_morning");
    run(DAY, 40);
    expect(director.tier).toBe("calm");
    expect(director.current!.performance.sequencer.form).toBe("calm");
  });

  test("an uncleared dungeon stirs without a monster in sight", () => {
    const { director, run } = setup();
    run(DUNGEON, 4);
    expect(themeOf(director)).toBe("under_the_old_stones");
    expect(director.tier).toBe("stirring");
  });

  test("a change of place fades the old theme out and brings the new one in a moment later", () => {
    const { director, run } = setup();
    run(DAY, 3);
    const meadow = director.current!.performance;
    run(DUNGEON, FRAME);
    expect(meadow.finished).toBe(true);
    expect(fake(meadow.fade_dry).gain.targets()).toContain(0);
    expect(themeOf(director)).toBe("under_the_old_stones");
    expect(director.current!.performance.next_bar_at).toBeGreaterThan(meadow.next_bar_at - 10);
    expect(director.current!.performance.queue).toHaveLength(0);
    run(DUNGEON, PLACE_START_DELAY_SECONDS + 1);
    expect(director.current!.performance.queue.length + director.current!.performance.last_note_end).toBeGreaterThan(0);
    // The old theme's nodes go once it and the hall's tail have died away
    run(DUNGEON, 12);
    expect(fake(meadow.fade_dry).disconnected).toBe(true);
  });

  test("nightfall lets the day's theme finish its phrase before the night's begins", () => {
    const { director, run } = setup();
    run(DAY, 3);
    const day = director.current!.performance;
    run(NIGHT, FRAME);
    expect(themeOf(director)).toBe("greenwold_morning");
    expect(day.finish_at_section_end).toBe(true);
    run(NIGHT, 30);
    expect(themeOf(director)).toBe("lanternlight");
    expect(fake(day.fade_dry).gain.targets()).not.toContain(0);
  });

  test("after its plays a calm theme rests, and danger wakes the music at once", () => {
    const { director, run } = setup();
    run(DAY, 170);
    expect(director.current).toBeNull();
    expect(director.resting_until).not.toBeNull();
    run(DAY, 0.5, 1);
    expect(themeOf(director)).toBe("greenwold_morning");
    // Into the fight by the next bar
    run(DAY, 3, 1);
    expect(director.current!.performance.sequencer.form).toBe("battle");
  });

  test("a rest ends on its own", () => {
    const { director, run } = setup();
    run(DAY, 170);
    expect(director.current).toBeNull();
    run(DAY, 101);
    expect(themeOf(director)).toBe("greenwold_morning");
  });

  test("leaving the world fades the music; releasing it says when it can be disconnected", () => {
    const { output, director, run } = setup();
    run(DAY, 3);
    const performance = director.current!.performance;
    run({ ...DAY, in_world: false }, FRAME);
    expect(director.current).toBeNull();
    expect(fake(performance.fade_dry).gain.targets()).toContain(0);
    const seconds: number = releaseMusicDirector(director, output.context.currentTime);
    expect(seconds).toBeGreaterThan(0);
    disconnectMusicDirector(director);
    expect(fake(performance.fade_dry).disconnected).toBe(true);
    expect(fake(director.dry).disconnected).toBe(true);
  });
});
