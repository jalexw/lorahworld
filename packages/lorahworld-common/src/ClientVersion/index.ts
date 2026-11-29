export {
  CLIENT_VERSION_HANDSHAKE_FIELD,
  CLIENT_VERSION_REFUSED,
  MAX_CLIENT_VERSION_LENGTH,
  clientVersionRefusalSchema,
  readHandshakeClientVersion,
  parseClientVersionRefusal,
  describeClientVersionRefusal,
} from "./client-version-handshake";
export type { ClientVersionRefusal } from "./client-version-handshake";
