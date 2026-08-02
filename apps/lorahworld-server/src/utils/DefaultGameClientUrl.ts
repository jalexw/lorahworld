const defaultGameClientUrl = "https://lorahworld.jalexw.ca" as const;

export default function DefaultGameClientUrl(): string {
  if (typeof process.env['DEFAULT_GAME_CLIENT_URL'] === 'string' && process.env['DEFAULT_GAME_CLIENT_URL'].length > 0) {
    return process.env['DEFAULT_GAME_CLIENT_URL'];
  } else {
    return defaultGameClientUrl
  }
}
