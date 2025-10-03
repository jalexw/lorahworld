import ServerConfigLoader, { type LorahworldServerConfig } from "./config";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
const lorahworldServerConfig: LorahworldServerConfig =
  ServerConfigLoader.load();
const { tickrate, ticks_per_game_day } = lorahworldServerConfig;

const milliseconds_per_tick: number = 1000 / tickrate;

const playerPositionsMap = new Map<string, [number, number, number]>();
const playerAppearancesMap = new Map<string, PlayerAppearanceDefinition>();

function spawnPlayer() {}

function gameTick(): void {}

function gameLoop(): void {
  let serverTime: number = 0;
}

export default gameLoop;
