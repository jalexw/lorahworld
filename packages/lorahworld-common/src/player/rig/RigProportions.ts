import type { BodyType } from "../valid-body-types";
import type { RigStyleId } from "./RigStyleId";

/** A tapered limb segment: the radius at each end of its cylinder. */
export interface ILimbSegmentRadii {
  readonly top: number;
  readonly bottom: number;
}

/**
 * Everything about the character rig that is a number: where the joints
 * sit (`PlayerModelShape` lays them out from these) and how thick the meshes
 * hung between them are (the client's body-part components read these).
 * One `RigProportions` per rig style; every measurement is in the rig's
 * own units at height scale 1, and the client scales the whole rig by the
 * appearance's height afterwards.
 *
 * Joint heights never depend on the body type — only the shoulder placement
 * and the mesh radii do — so a body type never changes physics or combat.
 */
export interface RigProportions {
  readonly id: RigStyleId;
  /** The editor's button label. */
  readonly label: string;
  /** One line describing the build. */
  readonly description: string;

  readonly joints: {
    /** Each foot's distance from the body's centre line. */
    readonly footDistanceFromCenter: number;
    /** Sole to ankle. */
    readonly ankleHeightAboveGround: number;
    /** Ankle to knee. */
    readonly shinLength: number;
    /** Knee to hip. */
    readonly femurLength: number;
    /** Hip centre to the top of the torso (the neck). */
    readonly torsoLength: number;
    /** How far below the torso top the shoulder joints sit. */
    readonly shoulderDistanceBelowTorsoTop: number;
    /** Shoulder joint distance from the centre line, per body type. */
    readonly shoulderDistanceFromCenter: Record<BodyType, number>;
    /** Shoulder to elbow. */
    readonly armLength: number;
    /** Elbow to hand. */
    readonly forearmLength: number;
    /** The rest-pose angle of the upper arm below horizontal, in degrees. */
    readonly tPoseShoulderAngleDegrees: number;
    /** Torso top to the head joint (the centre of the head sphere). */
    readonly headJointAboveTorsoTop: number;
  };

  readonly head: {
    /**
     * Uniform scale on the whole head space (the head sphere, eyes, hair,
     * hats) on top of the appearance's own `headScale`. The classic rig is
     * 1; a chibi build is drawn with a big head this way, so hair and eye
     * styles authored for the classic head keep fitting.
     */
    readonly scale: number;
    /** Radius of the unscaled head sphere (head space, see the client's `Head`). */
    readonly radius: number;
    /** Height of the eye sockets above the head centre (head space). */
    readonly eyeHeightAboveCenter: number;
  };

  readonly torso: {
    /** Section radii of the stacked torso, per body type. */
    readonly radii: Record<
      BodyType,
      {
        readonly pelvis: number;
        readonly waistBottom: number;
        readonly waistTop: number;
        readonly chestTop: number;
      }
    >;
  };

  readonly arms: {
    /** The deltoid ball at the shoulder, per body type. */
    readonly shoulderSphereRadius: Record<BodyType, number>;
    readonly upperArm: Record<BodyType, ILimbSegmentRadii>;
    readonly forearm: ILimbSegmentRadii;
    readonly elbowSphereRadius: number;
    readonly handSphereRadius: number;
  };

  readonly legs: {
    readonly hipSphereRadius: number;
    readonly kneeSphereRadius: number;
    readonly thigh: ILimbSegmentRadii;
    readonly shin: ILimbSegmentRadii;
    /** The shoe box's footprint. */
    readonly shoeLength: number;
    readonly shoeWidth: number;
  };
}
