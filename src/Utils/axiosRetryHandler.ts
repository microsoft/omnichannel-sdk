import { AxiosError, AxiosInstance, AxiosRequestConfig } from "axios";
import axiosRetry, { isNetworkError } from "axios-retry";
import Constants from "../Common/Constants";
import IAxiosRetryOptions from "../Interfaces/IAxiosRetryOptions";

const defaultTooManyRequestsRetryDelayInMs = 5000;
const maxRetryJitterInMs = 1000;

/**
 * Adds positive random jitter so throttled clients don't retry in lockstep, and never retry before the server-requested delay.
 */
const withJitter = (delayInMs: number): number => delayInMs + Math.floor(Math.random() * maxRetryJitterInMs);

/**
 * Determines if the error is retryable.
 *
 * @param error The Axios error.
 * @param retryOn429 Flag to indicate if retries should be attempted on 429 status code.
 * @returns True if the error is retryable, otherwise false.
 */
const shouldRetry = (error: AxiosError, retryOn429: boolean | undefined): boolean => {
  // Define default behavior for 429 retries in case the handler was not included by the caller.
  if (error.response?.status === Constants.tooManyRequestsStatusCode && !retryOn429) {
    return false;
  }
  return isRetryableError(error) || isNetworkError(error) || error.response?.status === 0 || !error.response?.status;
};

/**
 * Custom handler for HTTP calls with Axios. Handler allows retrying HTTP calls if they fail.
 *
 * @param axios Axios instance.
 * @param axiosRetryOptions Options for axios retry.
 */
const axiosRetryHandler = (axios: AxiosInstance, axiosRetryOptions: IAxiosRetryOptions) => { // eslint-disable-line @typescript-eslint/explicit-module-boundary-types
  const startedAt = axiosRetryOptions.retryBudgetInMs !== undefined ? performance.now() : 0;
  let attemptStartedAt = startedAt;
  let lastRetryError: AxiosError | undefined;

  // Default values
  if (axiosRetryOptions.retryOn429 === undefined || axiosRetryOptions.retryOn429 === null) {
    axiosRetryOptions.retryOn429 = false;
  }


  if (!axiosRetryOptions.shouldRetry) {
    axiosRetryOptions.shouldRetry = (error) => shouldRetry(error, axiosRetryOptions.retryOn429);
  }

  // Method to intercept responses outside the range of 2xx
  axiosRetry(axios, {
    retries: axiosRetryOptions.retries,
    retryCondition: (error: AxiosError) => {
      if (!axiosRetryOptions.shouldRetry?.(error)) {
        return false;
      }
      const { retryBudgetInMs } = axiosRetryOptions;
      if (retryBudgetInMs !== undefined && performance.now() - startedAt >= retryBudgetInMs) {
        return false;
      }
      return true;
    },
    onRetry: (retryCount: number, error: AxiosError, requestConfig: AxiosRequestConfig) => {
      lastRetryError = error;
      const { response } = error;
      const { headerOverwrites } = axiosRetryOptions;
      if (headerOverwrites && response?.headers) {
        for (const headerName of headerOverwrites) {
          const responseHeader = response?.headers[headerName.toLocaleLowerCase()];
          if (responseHeader && requestConfig.headers) {
            requestConfig.headers[headerName] = responseHeader;
          }
        }
      }
    },
    retryDelay: (retryCount: number, error: AxiosError) => {
      const { retryBudgetInMs } = axiosRetryOptions;
      const config = error.config;
      if (retryBudgetInMs !== undefined && config) {
        const now = performance.now();
        const attemptDuration = now - attemptStartedAt;
        const remaining = retryBudgetInMs - (now - startedAt);
        const timeout = Math.max(1, remaining + attemptDuration);
        config.timeout = config.timeout ? Math.min(config.timeout, timeout) : timeout;
        // axios-retry uses wall-clock time to subtract the attempt duration.
        if (config["axios-retry"]) {
          config["axios-retry"].lastRequestTime = Date.now() - attemptDuration;
        }
      }
      const timeBetweenRetry = axiosRetryOptions.waitTimeInMsBetweenRetries;
      const retryAfterHeader = error?.response?.headers?.["retry-after"];
      let retryAfterTime = timeBetweenRetry;

      if (retryAfterHeader) {
        const retryAfterValue = parseInt(retryAfterHeader);
        if (!isNaN(retryAfterValue)) {
          // Numeric retry-after is in seconds (RFC 9110 §10.2.3)
          retryAfterTime = retryAfterValue * 1000;
        } else {
          const retryAfterDate = new Date(retryAfterHeader);
          const currentTime = new Date().getTime();

          if (retryAfterDate && retryAfterDate instanceof Date && isFinite(retryAfterDate.getTime())) {
            retryAfterTime = Math.max(0, retryAfterDate.getTime() - currentTime);
          }
        }
        return withJitter(retryAfterTime);
      }
      if (error.response?.status === Constants.tooManyRequestsStatusCode) {
        return withJitter(defaultTooManyRequestsRetryDelayInMs);
      }
      return withJitter(Math.pow(2, retryCount) * timeBetweenRetry);
    },
  });

  const retryBudgetInMs = axiosRetryOptions.retryBudgetInMs;
  if (retryBudgetInMs !== undefined) {
    axios.interceptors.request.use((config) => {
      const now = performance.now();
      if ((config["axios-retry"]?.retryCount ?? 0) > 0) {
        const remaining = Math.floor(retryBudgetInMs - (now - startedAt));
        const timeout = Math.floor(config.timeout ? Math.min(config.timeout, remaining) : remaining);
        if (timeout < 1) {
          if (!lastRetryError) {
            throw new Error("Retry budget expired without a previous retry error");
          }
          return Promise.reject(lastRetryError);
        }
        config.timeout = timeout;
        axiosRetryOptions.onRetryDispatched?.();
      }
      attemptStartedAt = now;
      return config;
    });
  }
};

export function isRetryableError(error: AxiosError): boolean {
  return (
    error.code !== 'ECONNABORTED' &&
    (!error.response ||
      error.response.status === 429 ||
      (error.response.status >= 500 && error.response.status <= 599))
  );
}

/**
 * Number of retries axios-retry performed for a request.
 *
 * @param config The request config from an Axios response or error.
 * @returns The retry count, or 0 when the request was not retried.
 */
export function getRetryCount(config?: AxiosRequestConfig): number {
  return config?.["axios-retry"]?.retryCount ?? 0;
}

export function axiosRetryHandlerWithNotFound(axios: AxiosInstance, axiosRetryOptions: IAxiosRetryOptions): void {
  axiosRetryHandler(axios, {
    retries: axiosRetryOptions.retries,
    waitTimeInMsBetweenRetries: axiosRetryOptions.waitTimeInMsBetweenRetries,
    shouldRetry: (error) => shouldRetry(error, axiosRetryOptions.retryOn429) || error.response?.status === Constants.notFoundStatusCode,
  });
}

export default axiosRetryHandler;
