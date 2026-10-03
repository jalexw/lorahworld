import { describe, expect, test } from "bun:test";
import { PlayerModelShape } from "../PlayerModelShape";
import { createPlayerModelShape } from "../create-player-model-shape";
import { getCrouchHipDrop } from "../crouch-pose";
import {
  rigStyleIds,
  DEFAULT_RIG_STYLE_ID,
  RETIRED_RIG_STYLE_IDS,
  migrateRigStyleId,
} from "./RigStyleId";
import { createPlayerAppearanceDefinitionSchema } from "../player-appearance-definition";
import { z } from "zod";
import { CLASSIC_RIG } from "./styles/classic";
import {
  RIG_STYLES,
  listRigStyles,
  resolveRigProportions,
  resolveRigStyleId,
} from "./registry";

describe("rig style registry", () => {
  test("every rig style id has proportions keyed by its own id", () => {
    for (const id of rigStyleIds) {
      expect(RIG_STYLES[id].id).toBe(id);
      expect(RIG_STYLES[id].label.length).toBeGreaterThan(0);
      expect(RIG_STYLES[id].description.length).toBeGreaterThan(0);
    }
    expect(listRigStyles()).toHaveLength(rigStyleIds.length);
  });

  test("the classic rig is the default, and lays out its joints", () => {
    expect(DEFAULT_RIG_STYLE_ID).toBe("classic");
    expect(resolveRigStyleId(undefined)).toBe("classic");
    expect(resolveRigStyleId({ rigStyle: "nonsense" })).toBe("classic");
    expect(resolveRigProportions({ rigStyle: "petite" })).toBe(RIG_STYLES.petite);

    const classic = new PlayerModelShape({ rigStyle: "classic" });
    expect(classic.rig).toBe(CLASSIC_RIG);
    expect(classic.head.y).toBeCloseTo(2.168);
    expect(classic.torsoTop.y).toBeCloseTo(1.664);
    expect(classic.hipLeft.y).toBeCloseTo(0.82);
    expect(classic.chest.y).toBeCloseTo(1.383, 3);
    expect(classic.eyes.y).toBeCloseTo(2.186);
    expect(classic.top.y).toBeCloseTo(2.812);
    expect(getCrouchHipDrop(classic)).toBeCloseTo(0.253, 2);
  });

  test("every rig stands on the ground with its joints in anatomical order", () => {
    for (const id of rigStyleIds) {
      for (const bodyType of ["male", "female"] as const) {
        const shape = new PlayerModelShape({ rigStyle: id, bodyType });
        expect(shape.footLeft.y).toBe(0);
        expect(shape.ankleLeft.y).toBeGreaterThan(shape.footLeft.y);
        expect(shape.kneeLeft.y).toBeGreaterThan(shape.ankleLeft.y);
        expect(shape.hipLeft.y).toBeGreaterThan(shape.kneeLeft.y);
        expect(shape.torsoTop.y).toBeGreaterThan(shape.hipLeft.y);
        expect(shape.chest.y).toBeGreaterThan(shape.torsoCenter.y);
        expect(shape.shoulderLeft.y).toBeLessThan(shape.torsoTop.y);
        expect(shape.head.y).toBeGreaterThan(shape.torsoTop.y);
        expect(shape.eyes.y).toBeGreaterThan(shape.head.y);
        expect(shape.top.y).toBeGreaterThan(shape.eyes.y);
        // Hands hang below the elbows, elbows below the shoulders
        expect(shape.elbowLeft.y).toBeLessThan(shape.shoulderLeft.y);
        expect(shape.handLeft.y).toBeLessThan(shape.elbowLeft.y);
        // The arms stay clear of the ground even on the stubbiest build
        expect(shape.handLeft.y).toBeGreaterThan(shape.kneeLeft.y);
        // The head stands on a neck: its chin (about 0.6 of the head
        // sphere's radius below its centre) clears the base of the neck,
        // so the whole face shows above the shoulders
        expect(shape.head.y - 0.6 * shape.rig.head.scale * shape.rig.head.radius).toBeGreaterThan(
          shape.torsoTop.y - 0.05,
        );
        // ...but the neck is short: the cranium's underside overlaps it
        expect(shape.head.y - shape.rig.head.scale * shape.rig.head.radius).toBeLessThan(
          shape.torsoTop.y,
        );
        // Every build stands under three blocks at its default height, so a
        // default character walks the three-block tunnel upright
        expect(shape.top.y).toBeLessThan(3);
      }
    }
  });

  test("the petite build has a bigger head and narrower shoulders than the classic", () => {
    const classic = new PlayerModelShape({ rigStyle: "classic" });
    for (const id of ["petite"] as const) {
      const shape = new PlayerModelShape({ rigStyle: id });
      expect(shape.rig.head.scale).toBeGreaterThan(classic.rig.head.scale);
      expect(shape.shoulderRight.x).toBeLessThan(classic.shoulderRight.x);
      expect(shape.rig.arms.shoulderSphereRadius.male).toBeLessThan(
        classic.rig.arms.shoulderSphereRadius.male,
      );
      // Head as a share of standing height is bigger than the classic's
      expect(
        (shape.rig.head.scale * shape.rig.head.radius * 2) / shape.top.y,
      ).toBeGreaterThan(
        (classic.rig.head.scale * classic.rig.head.radius * 2) / classic.top.y,
      );
    }
  });

  test("every build is drawn cute: a big round head, well over a third of its height, shallower than it is wide", () => {
    for (const id of rigStyleIds) {
      const shape = new PlayerModelShape({ rigStyle: id });
      // The face, from the chin (about 0.5 of the head sphere's radius
      // below its centre) to the crown, as a share of the standing height
      const face: number = shape.rig.head.scale * shape.rig.head.radius * 1.7;
      expect(face / shape.top.y).toBeGreaterThan(0.37);
      expect(shape.rig.head.depth).toBeLessThan(1);
      expect(shape.rig.head.depth).toBeGreaterThan(0.7);
    }
  });

  test("every male build is broad and square-shouldered with defined deltoids; every female build slopes", () => {
    for (const id of rigStyleIds) {
      const { torso, arms } = RIG_STYLES[id];
      const male = torso.profile.male;
      const female = torso.profile.female;
      // A V: the chest broader than the hips, with no waist pinched in
      expect(male.chest).toBeGreaterThan(male.hips);
      expect(male.waist).toBeGreaterThanOrEqual(male.hips);
      expect(male.shoulderWidth).toBeGreaterThan(female.shoulderWidth);
      expect(male.shoulderSquareness).toBeGreaterThan(female.shoulderSquareness);
      expect(male.seat).toBeLessThan(female.seat);
      // A long shirt over short hips: the waistband lower, the crotch higher
      expect(male.waistband).toBeLessThan(female.waistband);
      expect(male.crotch).toBeLessThan(female.crotch);
      expect(arms.deltoid.male).toBeGreaterThan(arms.deltoid.female);
      expect(arms.shoulderSphereRadius.male).toBeGreaterThan(arms.shoulderSphereRadius.female);
      // The female build keeps its waist
      expect(female.waist).toBeLessThan(female.hips);
    }
  });

  test("the classic build keeps the shoulders, arms and eye line the bow clips were solved against", () => {
    // The bow clips (client) were posed numerically against these joints so
    // the bow hand, the string hand and the eye line up; the cute retune
    // made room for the bigger head with a shorter torso and legs instead
    const classic = new PlayerModelShape({ rigStyle: "classic" });
    expect(classic.eyes.y - classic.shoulderRight.y).toBeCloseTo(0.79, 3);
    expect(classic.shoulderRight.x).toBeCloseTo(0.5);
    expect(classic.rig.joints.armLength).toBe(0.42);
    expect(classic.rig.joints.forearmLength).toBe(0.4);
    expect(classic.rig.joints.tPoseShoulderAngleDegrees).toBe(70);
  });

  test("createPlayerModelShape reads the rig style and body type off an appearance", () => {
    const shape = createPlayerModelShape({ rigStyle: "petite", bodyType: "female" });
    expect(shape.rig).toBe(RIG_STYLES.petite);
    expect(shape.shoulderRight.x).toBe(
      RIG_STYLES.petite.joints.shoulderDistanceFromCenter.female,
    );
    expect(createPlayerModelShape(null).rig).toBe(CLASSIC_RIG);
    expect(createPlayerModelShape({ bodyType: "alien" }).shoulderRight.x).toBe(
      CLASSIC_RIG.joints.shoulderDistanceFromCenter.male,
    );
  });

  test("a retired rig style resolves to its replacement, and saved characters on it still load", () => {
    expect(RETIRED_RIG_STYLE_IDS.plush).toBe("petite");
    expect(RETIRED_RIG_STYLE_IDS.chibi).toBe("petite");
    for (const [retired, replacement] of Object.entries(RETIRED_RIG_STYLE_IDS)) {
      expect(rigStyleIds as readonly string[]).not.toContain(retired);
      expect(rigStyleIds).toContain(replacement);
      expect(migrateRigStyleId(retired)).toBe(replacement);
      expect(resolveRigStyleId({ rigStyle: retired })).toBe(replacement);
    }
    expect(migrateRigStyleId("petite")).toBe("petite");
    expect(migrateRigStyleId("nonsense")).toBeUndefined();
    // Nothing on the object prototype passes for a retired id
    expect(migrateRigStyleId("toString")).toBeUndefined();

    const schema = createPlayerAppearanceDefinitionSchema(z);
    expect(schema.parse({ version: 1, rigStyle: "plush" }).rigStyle).toBe("petite");
    // A character saved on the chibi build loads on the petite one
    expect(schema.parse({ version: 1, rigStyle: "chibi" }).rigStyle).toBe("petite");
    expect(resolveRigStyleId({ rigStyle: "chibi" })).toBe("petite");
    expect(schema.safeParse({ version: 1, rigStyle: "nonsense" }).success).toBe(false);
  });
});
