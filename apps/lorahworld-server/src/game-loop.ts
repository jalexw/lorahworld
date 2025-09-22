import ServerConfigLoader, { type LorahworldServerConfig } from "./config";

const lorahworldServerConfig: LorahworldServerConfig = ServerConfigLoader.load();
const { tickrate } = lorahworldServerConfig;

const playerPositionsMap = new Map<string, [number, number, number]>()

function gameTick(): void {}

function gameLoop(): void {

}

export default gameLoop;
