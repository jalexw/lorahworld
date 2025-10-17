// SocketUserMap.ts

export class SocketUserMap {
  private socketIdsToUsernameMap: Map<string, string>;

  public constructor() {
    this.socketIdsToUsernameMap = new Map();
  }

  public setAssociatedUser(socket_id: string, username: string): void {
    this.socketIdsToUsernameMap.set(socket_id, username);
    return;
  }

  public getAssociatedUser(socket_id: string): string {
    const user: string | undefined = this.socketIdsToUsernameMap.get(socket_id);
    if (user && typeof user === "string") {
      return user;
    }
    throw new Error("Failed to load user associated with given socket ID!");
  }
}

export default SocketUserMap;
