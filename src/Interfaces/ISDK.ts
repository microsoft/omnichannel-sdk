import FetchChatTokenResponse from "../Model/FetchChatTokenResponse";
import IDataMaskingInfo from "../Interfaces/IDataMaskingInfo";
import IGetChatConfigOptionalParams from "./IGetChatConfigOptionalParams";
import IGetPersistentChatHistoryOptionalParams from "./IGetPersistentChatHistoryOptionalParams";
import IGetQueueAvailabilityOptionalParams from "./IGetQueueAvailabilityOptionalParams";
import IReconnectableChatsParams from "../Interfaces/IReconnectableChatsParams";
import IReconnectAvailabilityOptionalParams from "./IReconnectAvailabilityOptionalParams";
import IRenewChatTokenOptionalParams from "./IRenewChatTokenOptionalParams";
import RenewChatTokenResponse from "../Model/RenewChatTokenResponse";

export default interface ISDK {
  getLcwFcsDetails(): Promise<object | void>;
  getChatConfig(requestId: string, bypassCache?: boolean, optionalParams?: IGetChatConfigOptionalParams): Promise<object | void>;
  getLWIDetails(requestId: string): Promise<object>;
  getChatToken(requestId: string): Promise<FetchChatTokenResponse>;
  sessionInit(requestId: string): Promise<void>;
  createConversation(requestId: string): Promise<FetchChatTokenResponse>;
  sessionClose(requestId: string): Promise<void>;
  getReconnectableChats(reconnectableChatsParams: IReconnectableChatsParams): Promise<object | void>;
  getReconnectAvailability(reconnectId: string, optionalParams: IReconnectAvailabilityOptionalParams): Promise<object | void>;
  submitPostChatResponse(requestId: string, postChatResponse: object): Promise<void>;
  getSurveyInviteLink(surveyOwnerId: string, surveyInviteAPIRequestBody: object): Promise<object>;
  getChatTranscripts(requestId: string, chatId: string, token: string): Promise<string>;
  getPersistentChatHistory(requestId?: string, getPersistentChatHistoryOptionalParams?: IGetPersistentChatHistoryOptionalParams): Promise<object>;
  emailTranscript(requestId: string, token: string, emailRequestBody: object): Promise<void>;
  fetchDataMaskingInfo(requestId: string): Promise<IDataMaskingInfo>;
  makeSecondaryChannelEventRequest(requestId: string, secondaryChannelEventRequestBody: object): Promise<void>;
  getAgentAvailability(requestId: string, queueAvailabilityOptionalParams: IGetQueueAvailabilityOptionalParams): Promise<object>
  sendTypingIndicator(requestId: string, currentLiveChatVersion: number): Promise<void>;
  midConversationAuthenticateChat(requestId: string, authenticateChatParams: { chatId: string; authenticatedUserToken: string }): Promise<void>;
  getUnreadMessageCount(authenticatedUserToken: string): Promise<object>;
  sendReadReceipt(requestId: string, messageId: string, authenticatedUserToken: string): Promise<void>;
  renewChatToken(requestId: string, renewChatTokenOptionalParams?: IRenewChatTokenOptionalParams): Promise<RenewChatTokenResponse>;
}
