/**
 * Where the eyes sit on the head, in head-space units (the cranium is a
 * sphere of radius 0.7 centred at the origin of the animated `head` group;
 * +z faces forward). These are the nominal sockets: each face's layout
 * (`face/face-layout.ts`) spreads them by its eye distance and seats each
 * eye against the sculpted face, flattened and set back into a socket so it
 * never bulges out of the head.
 *
 * Every eye style is authored in "unit eye space": an eye of size 1, centred
 * at its socket, whose eyeball reaches {@link EYE_FRONT_Z} toward the viewer.
 * The appearance's `eyeSize` scales that whole space (eyeball, pupil and lid
 * together), and the glasses frames are laid out from the same numbers, so
 * nothing about an eye has to be re-derived when it grows.
 */

/**
 * Horizontal distance of each eye socket from the face's centre line: set
 * wide apart, as a cute face's eyes are.
 */
export const EYE_SOCKET_X: number = 0.28;
/**
 * Height of the eye sockets above the head centre: low on the head, at
 * about the middle of the face, leaving a big round forehead above them —
 * the baby-faced proportion every cute character shares.
 */
export const EYE_SOCKET_Y: number = 0.02;
/** Nominal depth of the eye sockets in front of the head centre (the real seat is per face). */
export const EYE_SOCKET_Z: number = 0.6;

/** Radius of a size-1 round eyeball: big, for big bright eyes. */
export const EYE_RADIUS: number = 0.175;
/**
 * How far every size-1 eyeball reaches toward the viewer from its socket.
 * Styles keep to this so the pupil and the glasses can sit just in front of
 * any of them.
 */
export const EYE_FRONT_Z: number = EYE_RADIUS;
