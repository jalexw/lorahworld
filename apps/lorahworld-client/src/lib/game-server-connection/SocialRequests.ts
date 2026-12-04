// SocialRequests.ts
//
// Talking to other players: the server chat, whispers and the party. The
// whisper and the party's requests are acknowledged — each resolves with
// the server's answer (whom it reached, or a refusal with a reason) and
// rejects if none arrives within `timeoutMs`; what they did comes back to
// everyone concerned as its own event (`privateMessage`, `partyNotice`,
// `partyMessage`).

import type {
  AnswerPartyInviteRequest,
  InviteToPartyRequest,
  InviteToPartyResponse,
  PartyCommandResponse,
  PartyMemberRequest,
  SendChatMessageRequest,
  SendPartyMessageRequest,
  SendPrivateMessageRequest,
  SendPrivateMessageResponse,
} from "@lorahworld/common/SocketEvents";
import { emitAcknowledged } from "./emit-acknowledged";
import { LobbyRequests } from "./LobbyRequests";

export abstract class SocialRequests extends LobbyRequests {
  public sendChatMessage(request: SendChatMessageRequest): void {
    this.io.emit("sendChatMessage", request);
  }

  /**
   * Whisper to one other player (the chat's /msg and /r). The whisper
   * itself comes back as a `privateMessage`, like the recipient's copy.
   */
  public sendPrivateMessage(
    request: SendPrivateMessageRequest,
    timeoutMs: number,
  ): Promise<SendPrivateMessageResponse> {
    return emitAcknowledged(this.io, timeoutMs, "sendPrivateMessage", request);
  }

  /**
   * Invite the player named `to` into the local player's party (forming one
   * around them if they have none): the chat's /party invite and /invite,
   * the Players dialog's Invite.
   */
  public inviteToParty(
    request: InviteToPartyRequest,
    timeoutMs: number,
  ): Promise<InviteToPartyResponse> {
    return emitAcknowledged(this.io, timeoutMs, "inviteToParty", request);
  }

  /** Accept or decline the invitation of the party `party_id`. */
  public answerPartyInvite(
    request: AnswerPartyInviteRequest,
    timeoutMs: number,
  ): Promise<PartyCommandResponse> {
    return emitAcknowledged(this.io, timeoutMs, "answerPartyInvite", request);
  }

  /** Leave the local player's party. */
  public leaveParty(timeoutMs: number): Promise<PartyCommandResponse> {
    return emitAcknowledged(this.io, timeoutMs, "leaveParty");
  }

  /** As the party's leader, remove the member `uid`. */
  public removeFromParty(
    request: PartyMemberRequest,
    timeoutMs: number,
  ): Promise<PartyCommandResponse> {
    return emitAcknowledged(this.io, timeoutMs, "removeFromParty", request);
  }

  /** As the party's leader, hand the lead to the member `uid`. */
  public promotePartyLeader(
    request: PartyMemberRequest,
    timeoutMs: number,
  ): Promise<PartyCommandResponse> {
    return emitAcknowledged(this.io, timeoutMs, "promotePartyLeader", request);
  }

  /** Say something on the party's channel (the chat's /p). */
  public sendPartyMessage(
    request: SendPartyMessageRequest,
    timeoutMs: number,
  ): Promise<PartyCommandResponse> {
    return emitAcknowledged(this.io, timeoutMs, "sendPartyMessage", request);
  }

  /** Ask where the local player stands with parties (answered with a `partyUpdated`). */
  public queryParty(): void {
    this.io.emit("queryParty");
  }
}

export default SocialRequests;
