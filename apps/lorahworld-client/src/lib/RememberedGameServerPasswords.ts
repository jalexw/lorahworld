// RememberedGameServerPasswords.ts
//
// The data behind the connect form's "Remember password?" checkbox: a
// URL => password map the client persists so returning to a server that gates
// itself behind GAME_SERVER_PASSWORD does not mean retyping the password.
//
// Everything in here is pure so the keying and the autofill rules can be
// tested without a DOM or a store.

/** Persisted map of normalized game server URL => remembered password. */
export type RememberedGameServerPasswords = Readonly<Record<string, string>>;

/**
 * The key a game server URL is remembered under.
 *
 * Normalized so the same server typed two ways ("http://HOST:4269/" vs
 * "http://host:4269") reads back one remembered password: the host is
 * lowercased and a default port dropped by the URL parser, and a trailing
 * slash is trimmed off the path (a path is otherwise kept — a server may live
 * behind a prefix).
 *
 * Returns undefined for anything that is not a URL (the field is free text, so
 * this runs against half-typed values on the way to a valid one).
 */
export function normalizeGameServerUrlKey(
  game_server_url: string,
): string | undefined {
  const trimmed: string = game_server_url.trim();
  if (trimmed.length === 0) {
    return undefined;
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return undefined;
  }
  const path: string = parsed.pathname.replace(/\/+$/, "");
  return `${parsed.protocol}//${parsed.host}${path}`;
}

/** The password remembered for a game server URL, if there is one. */
export function lookupRememberedGameServerPassword(
  passwords: RememberedGameServerPasswords,
  game_server_url: string,
): string | undefined {
  const key: string | undefined = normalizeGameServerUrlKey(game_server_url);
  if (key === undefined) {
    return undefined;
  }
  const remembered: string | undefined = passwords[key];
  if (typeof remembered !== "string" || remembered.length === 0) {
    return undefined;
  }
  return remembered;
}

/**
 * Remember a password for a game server URL, returning the updated map.
 *
 * A blank password is nothing worth remembering (the field is optional and
 * servers without GAME_SERVER_PASSWORD want an empty handshake), so it forgets
 * the entry instead. Surrounding whitespace is trimmed to match
 * `withGameServerPassword`, which trims before putting the password on the
 * wire — remembering an untrimmed value would store something that never gets
 * sent.
 */
export function rememberGameServerPassword(
  passwords: RememberedGameServerPasswords,
  game_server_url: string,
  password: string | undefined,
): RememberedGameServerPasswords {
  const key: string | undefined = normalizeGameServerUrlKey(game_server_url);
  if (key === undefined) {
    return passwords;
  }
  const trimmed: string = (password ?? "").trim();
  if (trimmed.length === 0) {
    return forgetGameServerPassword(passwords, game_server_url);
  }
  if (passwords[key] === trimmed) {
    return passwords;
  }
  return { ...passwords, [key]: trimmed };
}

/** Forget the password remembered for a game server URL. */
export function forgetGameServerPassword(
  passwords: RememberedGameServerPasswords,
  game_server_url: string,
): RememberedGameServerPasswords {
  const key: string | undefined = normalizeGameServerUrlKey(game_server_url);
  if (key === undefined || !(key in passwords)) {
    return passwords;
  }
  const next: Record<string, string> = { ...passwords };
  delete next[key];
  return next;
}

export interface GameServerPasswordAutofillInput {
  /** What is remembered for the URL the form now points at. */
  remembered_password: string | undefined;
  /** What the password field currently holds. */
  current_password: string;
  /** What this form last auto-filled into the password field, if anything. */
  autofilled_password: string | undefined;
}

export interface GameServerPasswordAutofill {
  /** The value to write into the password field. */
  password: string;
  /** Whether "Remember password?" should be checked. */
  remember: boolean;
}

/**
 * Decide what the password field and the "Remember password?" checkbox should
 * read after the form is pointed at a (different) game server URL.
 *
 * Returns undefined to mean "leave both alone" — which is the answer whenever
 * the player has typed a password of their own, since silently replacing or
 * erasing hand-typed input is worse than making them re-check the box.
 */
export function resolveGameServerPasswordAutofill({
  remembered_password,
  current_password,
  autofilled_password,
}: GameServerPasswordAutofillInput): GameServerPasswordAutofill | undefined {
  const fieldIsOurs: boolean =
    current_password.length === 0 || current_password === autofilled_password;

  if (typeof remembered_password === "string") {
    if (!fieldIsOurs) {
      return undefined;
    }
    if (current_password === remembered_password) {
      return undefined;
    }
    return { password: remembered_password, remember: true };
  }

  // Nothing is remembered for this server: clear a password we filled in for
  // the previous one, but never a password the player typed.
  if (
    typeof autofilled_password === "string" &&
    autofilled_password.length > 0 &&
    current_password === autofilled_password
  ) {
    return { password: "", remember: false };
  }
  return undefined;
}
