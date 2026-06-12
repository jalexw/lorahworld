
import type { ILogger } from "@lorahworld/common/ILogger";
import type { ApiServerId, IRouteGuard, RouteGuardFactory } from "@schemavaults/auth-server-sdk";
import type { Server as BunHttpServer } from "bun";

export interface IAllowWebsocketUpgradeRequestOpts {
  req: Request;
  server: BunHttpServer<unknown>;
  route_guard_factory: RouteGuardFactory;
  api_server_id: ApiServerId;
  logger: ILogger;
}

/**
 * @param param0 IAllowWebsocketUpgradeRequestOpts
 * @returns A promise resolving if the incoming request is authenticated and allowed to upgrade. Throws if not allowed.
 */
export default async function allowWebsocketUpgradeRequest(
{
  req,
  server,
  route_guard_factory,
  api_server_id,
  logger
}: IAllowWebsocketUpgradeRequestOpts
) {
  const headers = req.headers;
  const authorizationHeader: string | null = headers.get('Authorization') ?? headers.get('authorization');
  if (!authorizationHeader || typeof authorizationHeader !== 'string') {
    throw new TypeError("Did not receive header 'Authorization'!");
  } else if (!authorizationHeader.startsWith('Bearer ')) {
    throw new TypeError("Authorization header did not start with 'Bearer ' prefix!");
  }

  const connection_upgrade_route_guard: IRouteGuard = await route_guard_factory.createGuardFromAuthHeader(
    'authenticated',
    authorizationHeader,
    api_server_id
  );
  if (!connection_upgrade_route_guard.isAccessAllowed || !connection_upgrade_route_guard.user) {
    throw new Error("Access is not allowed based on the provided access token.")
  }

  const user = connection_upgrade_route_guard.user;
  logger.verbose(`Allowing WebSocket connection upgrade from user '${user.uid}'...`);
  return;
}
