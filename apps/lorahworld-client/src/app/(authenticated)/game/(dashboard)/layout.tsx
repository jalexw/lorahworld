"use client";

// The lobby pages (lobby, character editor, admin worlds page) share the
// dashboard chrome: sidebar navigation, the server chat in the top bar and the
// "Leave Server" button. `/game/play` sits outside this route group so the
// game itself stays fullscreen.
export { default as default } from "./game-dashboard/GameDashboardLayout";
