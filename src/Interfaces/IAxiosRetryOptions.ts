
export default interface IAxiosRetryOptions {
  /**
   * Number of retries before failing.
   */
  retries: number | 0;
  /**
   * Whether to retry on 429 HTTP status code response
   */
  retryOn429?: boolean | true;
  /**
   * Maximum elapsed time from handler setup for starting and completing retries.
   * The first request retains its configured timeout.
   */
  retryBudgetInMs?: number;
  /** Called when a retry passes the budget check and is dispatched. */
  onRetryDispatched?(): void;
  /**
   * 
   * Function to handle logic and evaluate if retry should continue based on response results.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  shouldRetry?(error?: any, retryOn429?: boolean): boolean
  /**
   * Overwrite request headers on demand based on response headers of the same name
   */
  headerOverwrites?: string[];

  // wait time in milliseconds between retries
  waitTimeInMsBetweenRetries: number | 1000;
}
