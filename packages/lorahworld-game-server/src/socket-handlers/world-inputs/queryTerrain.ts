// queryTerrain.ts
//
// Ask for terrain chunks. Admins may query terrain anywhere; everyone else is
// clamped to the chunks around their own position
// (config.client_max_render_distance) by the game loop. Admin status is
// resolved here because only the main thread can reach the admin store.

import { z } from "zod";
import { createQueryTerrainRequestSchema } from "@lorahworld/common/Terrain";
import { error } from "@/utils/logger";
import describeError from "@/utils/describeError";
import type { TSocketEventHandler } from "../SocketEventHandler";

const queryTerrainRequestSchema = createQueryTerrainRequestSchema(z);

const queryTerrain: TSocketEventHandler<"queryTerrain"> =
  ({ socket, worlds, admins }) =>
  (query: unknown): void => {
    const parsed = queryTerrainRequestSchema.safeParse(query);
    if (!parsed.success) {
      error(`Received invalid terrain query from socket '${socket.id}'`);
      return;
    }
    const uid: string | undefined = socket.data.uid;
    const isAdminPromise: Promise<boolean> = uid
      ? admins.isAdmin(uid)
      : Promise.resolve(false);
    isAdminPromise
      .catch((): boolean => false)
      .then((isAdmin: boolean): void => {
        try {
          worlds.queryTerrain(socket.id, parsed.data, isAdmin);
        } catch (e: unknown) {
          error(`Error handling queryTerrain: ${describeError(e)}`);
        }
      });
  };

export default queryTerrain;
