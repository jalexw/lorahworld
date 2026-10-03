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
     * near 1; a cute build is drawn with a bigger head this way, so hair and eye
     * styles authored for the classic head keep fitting.
     */
    readonly scale: number;
    /** Radius of the unscaled head sphere (head space, see the client's `Head`). */
    readonly radius: number;
    /**
     * How deep the head is drawn front to back, as a share of its width
     * and height: the whole head space (the head, face, hair and hats) is
     * squashed by it, so a round head does not run long from the face to
     * the back of the skull.
     */
    readonly depth: number;
    /** Height of the eye sockets above the head centre (head space). */
    readonly eyeHeightAboveCenter: number;
  };

  readonly neck: {
    /** The neck's radius where it meets the torso, per body type. */
    readonly radius: Record<BodyType, number>;
  };

  readonly torso: {
    /**
     * The torso's silhouette per body type: half-widths of its cross
     * sections at the hips, the waist and the chest, how deep it is front
     * to back as a share of its width, how far a bust stands forward (0 for
     * none), and the shape of the shoulders and seat. The client lofts a
     * smooth body through them (see `Torso`), with the shoulders sloping
     * down from the neck.
     */
    readonly profile: Record<
      BodyType,
      {
        readonly hips: number;
        readonly waist: number;
        readonly chest: number;
        readonly depth: number;
        readonly bust: number;
        /**
         * The torso's half-width at the shoulder line as a share of the
         * shoulder joints' spread (at least the chest's): a broad, square
         * build reaches right out to the shoulder joints.
         */
        readonly shoulderWidth: number;
        /**
         * How much of the shoulder line's width the torso keeps as it rises
         * toward the neck: high for square shoulders, low for sloping ones.
         */
        readonly shoulderSquareness: number;
        /** How far the seat stands out behind, as a share of the thighs' radius. */
        readonly seat: number;
        /**
         * Where the trousers' waistband sits, as a share of the torso's
         * length above the hip joints: low makes a long shirt over short
         * hips, high a short shirt over tall ones.
         */
        readonly waistband: number;
        /**
         * How far below the hip joints the crotch sits, as a share of the
         * thighs' radius: shallow makes long legs under short hips.
         */
        readonly crotch: number;
      }
    >;
  };

  readonly arms: {
    /** The deltoid ball at the shoulder, per body type. */
    readonly shoulderSphereRadius: Record<BodyType, number>;
    readonly upperArm: Record<BodyType, ILimbSegmentRadii>;
    /**
     * How far the deltoid swells the top of the upper arm, just below the
     * shoulder, per body type — what gives a masculine build a defined
     * shoulder rather than a smooth slope into the arm.
     */
    readonly deltoid: Record<BodyType, number>;
    readonly forearm: ILimbSegmentRadii;
    readonly elbowSphereRadius: number;
    readonly handSphereRadius: number;
  };

  readonly legs: {
    readonly hipSphereRadius: number;
    readonly kneeSphereRadius: number;
    /** The thigh's radius at the hip and above the knee. */
    readonly thigh: ILimbSegmentRadii;
    /** The shin's radius below the knee and at the ankle (the calf swells between). */
    readonly shin: ILimbSegmentRadii;
    /** The shoe box's footprint. */
    readonly shoeLength: number;
    readonly shoeWidth: number;
  };
}
