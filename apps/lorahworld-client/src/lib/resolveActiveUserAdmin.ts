/** The part of a server player list entry the admin check needs. */
export interface IAdminFlaggedPlayer {
  uid: string;
  is_admin: boolean;
}

/**
 * Whether the server player list marks `uid` as an admin: null while there is
 * no list yet, false when the user is not on it.
 */
export function resolveActiveUserAdmin(
  players: readonly IAdminFlaggedPlayer[] | null,
  uid: string,
): boolean | null {
  if (players === null) {
    return null;
  }
  return players.find((player) => player.uid === uid)?.is_admin ?? false;
}

export default resolveActiveUserAdmin;
