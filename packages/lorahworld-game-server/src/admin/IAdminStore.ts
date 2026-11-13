// IAdminStore.ts
//
// Who is allowed to run privileged commands. An interface so the socket
// handlers can be tested with an in-memory fake instead of Postgres.

export interface IAdminStore {
  /** True when the given (authenticated) uid is an admin. */
  isAdmin(uid: string): Promise<boolean>;
  /** uids of every admin. */
  list(): Promise<readonly string[]>;
}
