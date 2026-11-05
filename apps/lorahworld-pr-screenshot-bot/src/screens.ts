// The set of game screens the bot captures. Shared by the capture script
// (which produces the PNGs) and the comment script (which embeds them in the
// pull request comment), so the two can never drift apart.

export interface ScreenDefinition {
  /** Output PNG basename (no extension). */
  id: string;
  /** Human-readable heading used in the PR comment. */
  title: string;
  /** One-line caption rendered under the heading in the PR comment. */
  description: string;
}

export const SCREENS = [
  {
    id: "first-join-welcome",
    title: "First-Join Welcome",
    description:
      "`/game/welcome` — the guided flow a player gets the first time they join a server (the lobby redirects here when the server lists no characters for them): name the character, pick a preset or random look, then create it and enter the world.",
  },
  {
    id: "game-lobby",
    title: "Game Lobby",
    description:
      "`/game/lobby` — inside the dashboard layout (sidebar navigation, server chat in the top bar): server info announced over the socket, the selected character with the way into the game, the connected player list, and the server chat panel.",
  },
  {
    id: "spawn-area-third-person",
    title: "Spawn Area — Third Person",
    description:
      "`/game/play` — the bot's character at the world spawn from the behind-the-back third-person camera, with terrain streamed from the game server.",
  },
  {
    id: "arrival-swoop",
    title: "Arriving in the World",
    description:
      "`/game/play` — a moment into the arrival as the loading screen lifts, held there through the debug handle: the camera swooping down from a high shot behind the character into their view, the mist lifting off the land, the iris opening over the corners, the HUD still held back.",
  },
  {
    id: "spawn-area-first-person",
    title: "Spawn Area — First Person",
    description:
      "`/game/play` — the same spawn seen through the character's eyes after swapping views with the V key.",
  },
  {
    id: "weather-clear",
    title: "Weather — Clear",
    description:
      "`/game/play` — the overworld sky in clear weather, first person at the horizon, after the bot (an admin on the CI server) runs the `setWeather` command.",
  },
  {
    id: "weather-cloudy",
    title: "Weather — Cloudy",
    description:
      "`/game/play` — the same view after switching the world to cloudy weather: the sky greys over and the light softens.",
  },
  {
    id: "weather-fog",
    title: "Weather — Fog",
    description:
      "`/game/play` — the same view in fog: a still grey mist closes the world in to a few dozen paces and washes the sky out toward it.",
  },
  {
    id: "weather-rain",
    title: "Weather — Rain",
    description:
      "`/game/play` — the same view in rain: dark overcast sky, dimmer light, and falling rain streaks around the camera.",
  },
  {
    id: "weather-storm",
    title: "Weather — Thunderstorm",
    description:
      "`/game/play` — the same view in a thunderstorm: a black sky, a downpour driven slantwise by the wind, and lightning flashing through it.",
  },
  {
    id: "sky-night-stars",
    title: "Sky — Stars at Night",
    description:
      "`/game/play` — clear weather at midnight (the bot runs the admin `setTime` command), looking north over the horizon: the stars that come out on clear nights under an open sky.",
  },
  {
    id: "sky-full-moon",
    title: "Sky — Full Moon",
    description:
      "`/game/play` — clear weather at midnight on the world's first night, looking up into the southern sky: the pixel-art full moon with its soft glow (the client's night sky draws only the part of the disc the sun lights, so other nights show its phases).",
  },
  {
    id: "sky-morning-sun",
    title: "Sky — Morning Sun",
    description:
      "`/game/play` — clear weather in the early morning, looking at the sun as it climbs from the eastern horizon toward the southern sky.",
  },
  {
    id: "multiplayer-two-players",
    title: "Multiplayer — Two Players",
    description:
      "`/game/play` — a second player joins the same world from a separate browser session, and the first player's camera is aimed at them: the remote character rendered by MultiPlayerRenderer, with its overhead health bar.",
  },
  {
    id: "touch-controls-phone",
    title: "Touch Controls — Phone",
    description:
      "`/game/play` from a phone-sized (844×390), touch-emulating browser context, rejoined as the first player: the on-screen controls a touch-first device gets — the movement stick, the Attack / Use / Jump / Crouch buttons, the menu row, the compact hotbar and the offer to play fullscreen (see the client's `mobile-touch-controls` skill).",
  },
  {
    id: "character-editor",
    title: "Character Editor",
    description:
      "`/game/character-editor` — appearance controls with the real-time 3D character preview.",
  },
] as const satisfies readonly ScreenDefinition[];

export type ScreenId = (typeof SCREENS)[number]["id"];
