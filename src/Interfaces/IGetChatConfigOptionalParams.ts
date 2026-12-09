export default interface IGetChatConfigOptionalParams {
  /**
   * Retries after the first request for this call only. A nonnegative integer overrides
   * maxRequestRetriesOnFailure; omitted or invalid values keep the configured default.
   */
  maxRetries?: number;
}
