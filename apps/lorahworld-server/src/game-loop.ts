import ServerConfigLoader, { type LorahworldServerConfig } from "./config";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player"
const lorahworldServerConfig: LorahworldServerConfig = ServerConfigLoader.load();
const { tickrate } = lorahworldServerConfig;

const playerPositionsMap = new Map<string, [number, number, number]>()
const playerAppearancesMap = new Map<string, PlayerAppearanceDefinition>

function spawnPlayer() {}

function gameTick(): void {}

function gameLoop(): void {

}

export default gameLoop;
