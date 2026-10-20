import { describe, expect, test } from "bun:test";
import { getStatusEffectDefinition } from "@lorahworld/common/StatusEffects";
import {
  buildStatusEffectChips,
  formatStatusEffectTimeLeft,
  getStatusEffectChipsKey,
  STATUS_EFFECT_EXPIRING_SECONDS,
  type IStatusEffectBarEntry,
} from "./status-effect-bar";

const TICKRATE = 40;

describe("formatStatusEffectTimeLeft", () => {
  test("seconds under a minute, minutes and seconds from one up, rounded up", () => {
    expect(formatStatusEffectTimeLeft(12)).toBe("12s");
    expect(formatStatusEffectTimeLeft(11.1)).toBe("12s");
    expect(formatStatusEffectTimeLeft(59.5)).toBe("1:00");
    expect(formatStatusEffectTimeLeft(90)).toBe("1:30");
    expect(formatStatusEffectTimeLeft(180)).toBe("3:00");
    expect(formatStatusEffectTimeLeft(-1)).toBe("0s");
  });
});

describe("buildStatusEffectChips", () => {
  test("no effects, no chips", () => {
    expect(buildStatusEffectChips({ effects: undefined, server_tick: 100, tickrate: TICKRATE })).toEqual([]);
    expect(buildStatusEffectChips({ effects: [], server_tick: 100, tickrate: TICKRATE })).toEqual([]);
  });

  test("the seconds left run from the latest server tick at the tickrate", () => {
    const [haste] = buildStatusEffectChips({
      effects: [{ effect_id: "haste", expires_tick: 1000 + 12 * TICKRATE }],
      server_tick: 1000,
      tickrate: TICKRATE,
    });
    expect(haste?.seconds_left).toBe(12);
    expect(haste?.time_label).toBe("12s");
    expect(haste?.expiring).toBe(false);
    expect(haste?.display_name).toBe(getStatusEffectDefinition("haste").display_name);
    expect(haste?.icon_path).toBe("/effects/haste.png");
    // Part of a second left still reads as a whole one
    const [soon] = buildStatusEffectChips({
      effects: [{ effect_id: "haste", expires_tick: 1010 }],
      server_tick: 1000,
      tickrate: TICKRATE,
    });
    expect(soon?.seconds_left).toBe(1);
    expect(soon?.expiring).toBe(true);
  });

  test("an effect blinks once it is within the expiring window", () => {
    const at = (seconds: number) =>
      buildStatusEffectChips({
        effects: [{ effect_id: "water_walking", expires_tick: seconds * TICKRATE }],
        server_tick: 0,
        tickrate: TICKRATE,
      })[0]?.expiring;
    expect(at(STATUS_EFFECT_EXPIRING_SECONDS)).toBe(true);
    expect(at(STATUS_EFFECT_EXPIRING_SECONDS + 1)).toBe(false);
  });

  test("an effect whose time is up is hidden before the server prunes it", () => {
    expect(
      buildStatusEffectChips({
        effects: [{ effect_id: "haste", expires_tick: 1000 }],
        server_tick: 1000,
        tickrate: TICKRATE,
      }),
    ).toEqual([]);
  });

  test("without the tick or the tickrate every effect shows, untimed", () => {
    const chips = buildStatusEffectChips({
      effects: [{ effect_id: "haste", expires_tick: 1000 }],
      server_tick: null,
      tickrate: TICKRATE,
    });
    expect(chips.map((chip) => [chip.seconds_left, chip.time_label, chip.expiring])).toEqual([
      [null, null, false],
    ]);
    expect(
      buildStatusEffectChips({
        effects: [{ effect_id: "haste", expires_tick: 1000 }],
        server_tick: 10,
        tickrate: null,
      })[0]?.time_label,
    ).toBeNull();
  });

  test("chips keep the registry's order whatever order the effects arrive in", () => {
    const effects: IStatusEffectBarEntry[] = [
      { effect_id: "lumen", expires_tick: 9000 },
      { effect_id: "barrier", expires_tick: 500, magnitude: 40 },
      { effect_id: "haste", expires_tick: 900 },
    ];
    expect(
      buildStatusEffectChips({ effects, server_tick: 0, tickrate: TICKRATE }).map(
        (chip) => chip.effect_id,
      ),
    ).toEqual(["haste", "barrier", "lumen"]);
  });

  test("a barrier shows the absorb it has left, rounded up; other effects show none", () => {
    const chips = buildStatusEffectChips({
      effects: [
        { effect_id: "barrier", expires_tick: 400, magnitude: 12.2 },
        { effect_id: "haste", expires_tick: 400, magnitude: 0.35 },
        { effect_id: "water_walking", expires_tick: 400 },
      ],
      server_tick: 0,
      tickrate: TICKRATE,
    });
    expect(chips.map((chip) => [chip.effect_id, chip.amount_label])).toEqual([
      ["haste", null],
      ["water_walking", null],
      ["barrier", "13"],
    ]);
    // A barrier with no magnitude of its own holds the effect's default
    const [fresh] = buildStatusEffectChips({
      effects: [{ effect_id: "barrier", expires_tick: 400 }],
      server_tick: 0,
      tickrate: TICKRATE,
    });
    expect(fresh?.amount_label).toBe(
      String(getStatusEffectDefinition("barrier").magnitude?.default),
    );
  });

  test("the label and tooltip name the effect, its strength and the time left", () => {
    const [haste] = buildStatusEffectChips({
      effects: [{ effect_id: "haste", expires_tick: 12 * TICKRATE, magnitude: 0.35 }],
      server_tick: 0,
      tickrate: TICKRATE,
    });
    expect(haste?.label).toBe("Haste, Movement speed +35%, 12 seconds left");
    expect(haste?.title).toContain(getStatusEffectDefinition("haste").description);
    const [concealed] = buildStatusEffectChips({
      effects: [{ effect_id: "concealed", expires_tick: TICKRATE }],
      server_tick: 0,
      tickrate: TICKRATE,
    });
    expect(concealed?.label).toBe("Concealed, 1 second left");
  });
});

describe("getStatusEffectChipsKey", () => {
  test("changes when a shown second or amount changes, not between them", () => {
    const key = (server_tick: number, magnitude = 40) =>
      getStatusEffectChipsKey(
        buildStatusEffectChips({
          effects: [{ effect_id: "barrier", expires_tick: 400, magnitude }],
          server_tick,
          tickrate: TICKRATE,
        }),
      );
    // Ticks 1 and 39 are both within the tenth second left
    expect(key(1)).toBe(key(39));
    expect(key(1)).not.toBe(key(41));
    expect(key(1)).not.toBe(key(1, 25));
  });
});
