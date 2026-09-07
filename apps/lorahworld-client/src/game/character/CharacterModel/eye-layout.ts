/**
 * Where the eyes sit on the head, in head-space units (the head is a sphere
 * of radius 0.7 centred at the origin of the animated `head` group; +z faces
 * forward).
 *
 * Every eye style is authored in "unit eye space": an eye of size 1, centred
 * at its socket, whose eyeball reaches {@link EYE_FRONT_Z} toward the viewer.
 * The appearance's `eyeSize` scales that whole space (eyeball, pupil and lid
 * together), and the glasses frames are laid out from the same numbers, so
 * nothing about an eye has to be re-derived when it grows.
 */

/** Horizontal distance of each eye socket from the face's centre line. */
export const EYE_SOCKET_X: number = 0.25;
/** Height of the eye sockets above the head centre. */
export const EYE_SOCKET_Y: number = 0.1;
/** Depth of the eye sockets in front of the head centre. */
export const EYE_SOCKET_Z: number = 0.6;

/** Radius of a size-1 round eyeball. */
export const EYE_RADIUS: number = 0.15;
/**
 * How far every size-1 eyeball reaches toward the viewer from its socket.
 * Styles keep to this so the pupil and the glasses can sit just in front of
 * any of them.
 */
export const EYE_FRONT_Z: number = EYE_RADIUS;
