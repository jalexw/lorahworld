export interface ServerPlayerState {
  username: string;
  position: [number, number, number];
  velocity: [number, number, number];
  animation: string;
  lastUpdate: number;
  alive: boolean;
}
