/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-empty-function */

import * as axiosRetryHandler from "../src/Utils/axiosRetryHandler";
import * as uuidvModule from "../src/Utils/uuid";

import { BrowserInfo } from "../src/Utils/BrowserInfo";
import Constants from "../src/Common/Constants";
import { DeviceInfo } from "../src/Utils/DeviceInfo";
import IGetChatTranscriptsOptionalParams from "../src/Interfaces/IGetChatTranscriptsOptionalParams";
import IGetPersistentChatHistoryOptionalParams from "../src/Interfaces/IGetPersistentChatHistoryOptionalParams";
import IGetQueueAvailabilityOptionalParams from "../src/Interfaces/IGetQueueAvailabilityOptionalParams";
import IGetSurveyInviteLinkOptionalParams from "../src/Interfaces/IGetSurveyInviteLinkOptionalParams";
import ILogger from "../src/Model/ILogger";
import IOCSDKLogData from "../src/Model/IOCSDKLogData";
import IOmnichannelConfiguration from "../src/Interfaces/IOmnichannelConfiguration";
import IReconnectableChatsParams from "../src/Interfaces/IReconnectableChatsParams";
import ISDKConfiguration from "../src/Interfaces/ISDKConfiguration";
import ISecondaryChannelEventOptionalParams from "../src/Interfaces/ISecondaryChannelEventOptionalParams";
import ISessionCloseOptionalParams from "../src/Interfaces/ISessionCloseOptionalParams";
import ISessionInitOptionalParams from "../src/Interfaces/ISessionInitOptionalParams";
import ISubmitPostChatResponseOptionalParams from "../src/Interfaces/ISubmitPostChatResponseOptionalParams";
import IValidateAuthChatRecordOptionalParams from "../src/Interfaces/IValidateAuthChatRecordOptionalParams";
import { LocationInfo } from "../src/Utils/LocationInfo";
import { LogLevel } from "../src/Model/LogLevel";
import MockAdapter from 'axios-mock-adapter';
import OCSDKLogger from "../src/Common/OCSDKLogger";
import OmnichannelHTTPHeaders from "../src/Common/OmnichannelHTTPHeaders";
import { OSInfo } from "../src/Utils/OSInfo";
import SDK from "../src/SDK";
import { OCSDKTelemetryEvent, SDKError } from "../src/Common/Enums";
import axios, { AxiosAdapter, AxiosError as AxiosRequestError, AxiosHeaders, InternalAxiosRequestConfig } from "axios";

describe("SDK unit tests", () => {

    const requestId = "requestId";
    const errorWithAxiosMessage = "Error with axios";
    const AxiosError = new Error(errorWithAxiosMessage);
    (AxiosError as any).response = {
      status: 0
    };
    let ochannelConfig: any;
    let dataMock: any;
    let uuidvSpy: any;
    let axiosInstMock: any;
    let axiosInstEmptyMock:any;
    let axiosInstMockWithError: any;
    let ocsdkLogger: any;
    const logger = {
        logClientSdkTelemetryEvent: (loglevel: LogLevel,
            logData: IOCSDKLogData): void => { }
    } as ILogger;
   
    beforeEach(() => {
        ochannelConfig = {
            channelId: "lcw",
            orgId: "NotBadId",
            orgUrl: "SomeUrl",
            widgetId: "IdId"
        };
        ocsdkLogger = new OCSDKLogger(logger);
        dataMock = { data: { requestId: "someId" }, headers: {} };
        uuidvSpy = spyOn(uuidvModule, "uuidv4").and.returnValue("reqId");
        spyOn(axiosRetryHandler, "default").and.callFake(() => {});
        spyOn(axiosRetryHandler, "axiosRetryHandlerWithNotFound").and.callFake(() => {});
        axiosInstMock = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve(dataMock));
        axiosInstMockWithError = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.reject(AxiosError));
        axiosInstEmptyMock = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve({data: {}, headers: {}}));
    });

    describe("Test constructor", () => {

        it("Constructor with valid parameters", () => {
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            expect(sdk).not.toBeUndefined();
        });

        it("Should use default configuration if not set", () => {
          const sdkConfig = {
              getChatTokenTimeBetweenRetriesOnFailure: 8000,
              maxRequestRetriesOnFailure: 2
          };

          const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, sdkConfig as ISDKConfiguration);
          expect((sdk as any).configuration.getChatTokenTimeBetweenRetriesOnFailure).toEqual(sdkConfig.getChatTokenTimeBetweenRetriesOnFailure);
          expect((sdk as any).configuration.maxRequestRetriesOnFailure).toEqual(sdkConfig.maxRequestRetriesOnFailure);
          expect((sdk as any).configuration.getChatTokenRetryOn429).toEqual((SDK as any).defaultConfiguration.getChatTokenRetryOn429);
          expect((sdk as any).configuration.getChatTokenRetryCount).toEqual((SDK as any).defaultConfiguration.getChatTokenRetryCount);
          expect((sdk as any).configuration.defaultRequestTimeout).toEqual((SDK as any).defaultConfiguration.defaultRequestTimeout);
          expect((sdk as any).configuration.requestTimeoutConfig).toEqual((SDK as any).defaultConfiguration.requestTimeoutConfig);

          for (const key in Object.keys((SDK as any).defaultConfiguration.requestTimeoutConfig)) {
            expect((sdk as any).configuration.requestTimeoutConfig[`${key}`]).toEqual((SDK as any).defaultConfiguration.requestTimeoutConfig[`${key}`]);
          }
        });

        it("Should use individual default endpoint timeout configurations if not set", () => {
            const sdkConfig = {
                requestTimeoutConfig: {
                    getChatConfig: 60000
                }
            };
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, sdkConfig as ISDKConfiguration);
            for (const key in Object.keys((SDK as any).defaultConfiguration.requestTimeoutConfig)) {
                if (key === "getChatConfig") {
                    expect((sdk as any).configuration.requestTimeoutConfig[`${key}`]).toBeGreaterThan((SDK as any).defaultConfiguration.requestTimeoutConfig[`${key}`]);
                } else {
                    expect((sdk as any).configuration.requestTimeoutConfig[`${key}`]).toEqual((SDK as any).defaultConfiguration.requestTimeoutConfig[`${key}`]);
                }
            }
          });

        it("Should throw exception about incorrect channel id", () => {
            ochannelConfig.channelId = "channel";
            expect(() => new SDK(ochannelConfig as IOmnichannelConfiguration)).toThrowError("Invalid channelId");
        });

        it("Should throw exception about missing Omnichannel config key", () => {
            const config = {
                channelId: "lcw",
                orgId: "NotBadId",
                orgUrl: "SomeUrl"
            };
            expect(() => new SDK(config as IOmnichannelConfiguration)).toThrowError("Missing 'widgetId' in OmnichannelConfiguration");
        });
    });

    describe("Test getChatConfig method", () => {

        it("Test getChatConfig method with pluggable telemetry", async () => {
            spyOn<any>(axios, "create").and.returnValue({ get: jasmine.createSpy("get").and.callFake(() => Promise.resolve(dataMock)) });
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            await sdk.getChatConfig("");
            expect(uuidvSpy).toHaveBeenCalled();
            expect(axios.create).toHaveBeenCalled();
            expect(axiosRetryHandler.default).toHaveBeenCalled();
            expect(ocsdkLogger.log).toHaveBeenCalled();
        });

        it("Test getChatConfig method without pluggable telemetry", async () => {
            spyOn<any>(axios, "create").and.returnValue({ get: jasmine.createSpy("get").and.callFake(() => Promise.resolve(dataMock)) });
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            await sdk.getChatConfig("");
            expect(uuidvSpy).toHaveBeenCalled();
            expect(axios.create).toHaveBeenCalled();
            expect(axiosRetryHandler.default).toHaveBeenCalled();
            expect(ocsdkLogger.log).not.toHaveBeenCalled();
        });

        it("getChatConfig should retry on 429 by default", async () => {
            spyOn<any>(axios, "create").and.returnValue({ get: jasmine.createSpy("get").and.callFake(() => Promise.resolve(dataMock)) });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            await sdk.getChatConfig("");
            expect((sdk as any).configuration.getChatConfigRetryOn429).toBe(true);
            expect(axiosRetryHandler.default).toHaveBeenCalledWith(jasmine.anything(), jasmine.objectContaining({ retryOn429: true }));
        });

        it("getChatConfig should not retry on 429 when getChatConfigRetryOn429 is false", async () => {
            spyOn<any>(axios, "create").and.returnValue({ get: jasmine.createSpy("get").and.callFake(() => Promise.resolve(dataMock)) });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, { getChatConfigRetryOn429: false } as ISDKConfiguration);
            await sdk.getChatConfig("");
            expect(axiosRetryHandler.default).toHaveBeenCalledWith(jasmine.anything(), jasmine.objectContaining({ retryOn429: false }));
        });

        describe("getChatConfig retry budget", () => {
            let mock: MockAdapter;
            let now: number;
            let wallOffset: number;
            let extraDelay: number;
            let requestTimeouts: number[];
            let logSpy: jasmine.Spy;

            beforeEach(() => {
                (axiosRetryHandler.default as jasmine.Spy).and.callThrough();
                mock = new MockAdapter(axios);
                now = 100000;
                wallOffset = 0;
                extraDelay = 0;
                requestTimeouts = [];
                logSpy = spyOn(logger, "logClientSdkTelemetryEvent");
                spyOn(Date, "now").and.callFake(() => now + wallOffset);
                spyOn(performance, "now").and.callFake(() => now);
                spyOn(Math, "random").and.returnValue(0.5);
                const originalSetTimeout = window.setTimeout.bind(window);
                spyOn(window, "setTimeout").and.callFake(((handler: () => void, delay = 0) => {
                    now += delay + extraDelay;
                    return originalSetTimeout(handler, 0);
                }) as any);
            });

            afterEach(() => mock.restore());

            it("does not dispatch a retry after a delayed timer passes the deadline", async () => {
                extraDelay = 30000;
                mock.onGet(/.*/).reply(429);
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);

                try {
                    await sdk.getChatConfig(requestId);
                    fail("Expected the original 429");
                } catch (error: any) {
                    expect(error.response.status).toBe(429);
                }

                expect(mock.history.get.length).toBe(1);
                expect(logSpy.calls.allArgs().find((args) => args[1]?.Event === "GetChatConfigFailed")?.[1].RetryCount).toBe(0);
            });

            it("does not dispatch a retry with less than one millisecond remaining", async () => {
                extraDelay = 24499.5;
                mock.onGet(/.*/).replyOnce(429).onGet(/.*/).replyOnce(200, {});
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

                try {
                    await sdk.getChatConfig(requestId);
                    fail("Expected the original 429");
                } catch (error: any) {
                    expect(error.response.status).toBe(429);
                }

                expect(mock.history.get.length).toBe(1);
            });

            it("rounds down the retry timeout when more than one millisecond remains", async () => {
                extraDelay = 24498.5;
                mock.onGet(/.*/).replyOnce(429).onGet(/.*/).replyOnce((config) => {
                    requestTimeouts.push(config.timeout ?? 0);
                    return [200, {}];
                });
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

                await expectAsync(sdk.getChatConfig(requestId)).toBeResolved();

                expect(requestTimeouts).toEqual([1]);
            });

            it("does not dispatch a retry when the configured timeout has less than one millisecond left", async () => {
                mock.onGet(/.*/).replyOnce(() => {
                    now += 4499.5;
                    return [429, {}];
                }).onGet(/.*/).replyOnce(200, {});
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, { defaultRequestTimeout: 10000 } as ISDKConfiguration);

                await expectAsync(sdk.getChatConfig(requestId)).toBeRejected();

                expect(mock.history.get.length).toBe(1);
            });

            it("rounds down the configured retry timeout when it has more than one millisecond left", async () => {
                mock.onGet(/.*/).replyOnce(() => {
                    now += 4498.5;
                    return [429, {}];
                }).onGet(/.*/).replyOnce((config) => {
                    requestTimeouts.push(config.timeout ?? 0);
                    return [200, {}];
                });
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, { defaultRequestTimeout: 10000 } as ISDKConfiguration);

                await expectAsync(sdk.getChatConfig(requestId)).toBeResolved();

                expect(requestTimeouts).toEqual([1]);
            });

            it("limits the retry timeout to the remaining budget after a delayed timer", async () => {
                extraDelay = 13500;
                mock.onGet(/.*/).replyOnce(() => {
                    now += 1000;
                    return [429, {}];
                }).onGet(/.*/).replyOnce((config) => {
                    requestTimeouts.push(config.timeout ?? 0);
                    return [200, {}];
                });
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

                await expectAsync(sdk.getChatConfig(requestId)).toBeResolved();

                expect(requestTimeouts).toEqual([10000]);
            });

            it("keeps the retry budget when the wall clock moves backwards", async () => {
                mock.onGet(/.*/).replyOnce(() => {
                    now += 1000;
                    wallOffset = -60000;
                    return [429, {}];
                }).onGet(/.*/).replyOnce((config) => {
                    requestTimeouts.push(config.timeout ?? 0);
                    return [200, {}];
                });
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

                await expectAsync(sdk.getChatConfig(requestId)).toBeResolved();

                expect(requestTimeouts).toEqual([23500]);
            });

            it("bounds requests and elapsed time for repeated 429 responses without Retry-After", async () => {
                mock.onGet(/.*/).reply((config) => {
                    requestTimeouts.push(config.timeout ?? 0);
                    now += 1000;
                    return [429, {}];
                });
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

                await expectAsync(sdk.getChatConfig(requestId)).toBeRejected();

                expect(mock.history.get.length).toBe(5);
                expect(now - 100000).toBe(27000);
                expect(requestTimeouts).toEqual([120000, 23500, 17000, 10500, 4000]);
            });

            it("honors Retry-After and stops when the next delay exceeds the remaining budget", async () => {
                mock.onGet(/.*/).reply((config) => {
                    requestTimeouts.push(config.timeout ?? 0);
                    now += 1000;
                    return [429, {}, { "retry-after": "10" }];
                });
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);

                await expectAsync(sdk.getChatConfig(requestId)).toBeRejected();

                expect(mock.history.get.length).toBe(3);
                expect(logSpy.calls.allArgs().find((args) => args[1]?.Event === "GetChatConfigFailed")?.[1].RetryCount).toBe(2);
                expect(now - 100000).toBe(24000);
                expect(requestTimeouts).toEqual([120000, 18500, 7000]);
            });

            it("does not retry when Retry-After exceeds the whole budget", async () => {
                mock.onGet(/.*/).reply(429, {}, { "retry-after": "31" });
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

                await expectAsync(sdk.getChatConfig(requestId)).toBeRejected();

                expect(mock.history.get.length).toBe(1);
                expect(now - 100000).toBe(0);
            });

            it("sends one request and preserves the configured timeout when maxRetries is zero", async () => {
                mock.onGet(/.*/).reply(429);
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

                await expectAsync(sdk.getChatConfig(requestId, false, { maxRetries: 0 })).toBeRejected();

                expect(mock.history.get.length).toBe(1);
                expect(mock.history.get[0].timeout).toBe(120000);
            });

            it("uses the per-call retry limit without changing later calls", async () => {
                mock.onGet(/.*/).reply(429);
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

                await expectAsync(sdk.getChatConfig(requestId, false, { maxRetries: 1 })).toBeRejected();
                expect(mock.history.get.length).toBe(2);
                mock.resetHistory();
                await expectAsync(sdk.getChatConfig(requestId, false, { maxRetries: -1 })).toBeRejected();
                expect(mock.history.get.length).toBe(6);
            });

            it("still caps 5xx retries when 429 retries are disabled", async () => {
                mock.onGet(/.*/).reply((config) => {
                    requestTimeouts.push(config.timeout ?? 0);
                    return [503, {}, { "retry-after": "10" }];
                });
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, { getChatConfigRetryOn429: false } as ISDKConfiguration);

                await expectAsync(sdk.getChatConfig(requestId)).toBeRejected();

                expect(mock.history.get.length).toBe(3);
                expect(requestTimeouts[0]).toBe(120000);
                expect(now - 100000).toBe(21000);
            });

            it("keeps a shorter configured timeout", async () => {
                mock.onGet(/.*/).reply(429);
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, { defaultRequestTimeout: 5000 } as ISDKConfiguration);

                await expectAsync(sdk.getChatConfig(requestId)).toBeRejected();

                expect(mock.history.get.length).toBe(1);
                expect(mock.history.get[0].timeout).toBe(5000);
            });

            it("applies the budget when the configured timeout is unlimited", async () => {
                mock.onGet(/.*/).reply((config) => {
                    requestTimeouts.push(config.timeout ?? 0);
                    return [429, {}, { "retry-after": "10" }];
                });
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, { defaultRequestTimeout: 0 } as ISDKConfiguration);

                await expectAsync(sdk.getChatConfig(requestId)).toBeRejected();

                expect(requestTimeouts).toEqual([0, 19500, 9000]);
                expect(mock.history.get.length).toBe(3);
                expect(now - 100000).toBe(21000);
            });

            it("keeps the first request timeout and skips retries after the budget expires", async () => {
                mock.onGet(/.*/).reply(() => {
                    now += 45000;
                    return [429, {}];
                });
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

                await expectAsync(sdk.getChatConfig(requestId)).toBeRejected();

                expect(mock.history.get.length).toBe(1);
                expect(mock.history.get[0].timeout).toBe(120000);
            });

            it("accepts a slow first response within the configured timeout", async () => {
                mock.onGet(/.*/).reply(() => {
                    now += 45000;
                    return [200, { LiveChatVersion: 2 }];
                });
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

                await expectAsync(sdk.getChatConfig(requestId)).toBeResolved();

                expect(mock.history.get.length).toBe(1);
                expect(mock.history.get[0].timeout).toBe(120000);
            });
        });

        describe("getChatConfig retry count telemetry", () => {
            let mock: MockAdapter;
            let logSpy: jasmine.Spy;

            const findLoggedEvent = (eventName: string): any => logSpy.calls.allArgs().find((args) => args[1]?.Event === eventName)?.[1];

            beforeEach(() => {
                (axiosRetryHandler.default as jasmine.Spy).and.callThrough();
                mock = new MockAdapter(axios);
                // Spy at the consumer-facing logger so the assertion covers the TelemetryHelper field mapping
                logSpy = spyOn(logger, "logClientSdkTelemetryEvent").and.callFake(() => { });
                spyOn(Math, "random").and.returnValue(0);

                // Fire retry delays immediately so specs don't wait real seconds
                const originalSetTimeout = window.setTimeout.bind(window);
                spyOn(window, "setTimeout").and.callFake(((handler: () => void) => originalSetTimeout(handler, 0)) as any);
            });

            afterEach(() => {
                mock.restore();
            });

            it("logs the retry count when getChatConfig recovers after a 429", async () => {
                mock.onGet(/.*/).replyOnce(429).onGet(/.*/).replyOnce(200, { LiveChatVersion: 2 });
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);

                await sdk.getChatConfig("");

                expect(mock.history.get.length).toBe(2);
                expect(findLoggedEvent("GetChatConfigSucceeded").RetryCount).toBe(1);
            });

            it("logs the retry count when getChatConfig fails after exhausting retries on 429", async () => {
                mock.onGet(/.*/).reply(429);
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);

                await expectAsync(sdk.getChatConfig("")).toBeRejected();

                const maxRetries = (SDK as any).defaultConfiguration.maxRequestRetriesOnFailure;
                expect(mock.history.get.length).toBe(maxRetries + 1);
                expect(findLoggedEvent("GetChatConfigFailed").RetryCount).toBe(maxRetries);
            });

            it("logs a retry count of 0 when getChatConfig succeeds on the first attempt", async () => {
                mock.onGet(/.*/).replyOnce(200, { LiveChatVersion: 2 });
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);

                await sdk.getChatConfig("");

                expect(findLoggedEvent("GetChatConfigSucceeded").RetryCount).toBe(0);
            });
        });

        it("Test getChatConfig method to set LiveChatVersion", async () => {
            const configmock = {data: { requestId: "someId", LiveChatVersion: 2 }, headers: {}};
            spyOn<any>(axios, "create").and.returnValue({ get: jasmine.createSpy("get").and.callFake(() => Promise.resolve(configmock)) });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            const result = await sdk.getChatConfig("") as any;
            expect(axios.create).toHaveBeenCalled();
            expect(result.LiveChatVersion).toEqual(sdk.liveChatVersion);
        });

        // Bug fix tests: Handle empty string response (ADO #6383438)
        it("getChatConfig should handle empty string response without TypeError", async () => {
            // Simulate backend returning empty string instead of object
            const emptyStringResponse = { data: "", headers: { date: "Mon, 12 May 2026 15:04:00 GMT" } };
            spyOn<any>(axios, "create").and.returnValue({
                async get(endpoint: any) {
                    return emptyStringResponse;
                }
            });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = await sdk.getChatConfig("test-request-id");

            // Should return the empty string without throwing TypeError
            expect(result).toEqual("");
            // Should not have headers property when data is not an object
            expect((result as any).headers).toBeUndefined();
        });

        it("getChatConfig should handle null response without TypeError", async () => {
            const nullResponse = { data: null, headers: { date: "Mon, 12 May 2026 15:04:00 GMT" } };
            spyOn<any>(axios, "create").and.returnValue({
                async get(endpoint: any) {
                    return nullResponse;
                }
            });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = await sdk.getChatConfig("test-request-id");

            expect(result).toBeNull();
        });

        it("getChatConfig should add headers property when data is valid object", async () => {
            const validResponse = {
                data: { requestId: "someId", LiveChatVersion: 2 },
                headers: { date: "Mon, 12 May 2026 15:04:00 GMT" }
            };
            spyOn<any>(axios, "create").and.returnValue({
                async get(endpoint: any) {
                    return validResponse;
                }
            });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result: any = await sdk.getChatConfig("test-request-id");

            // Should successfully add headers property to object response
            expect(result.headers).toBeDefined();
            expect(result.headers.date).toEqual("Mon, 12 May 2026 15:04:00 GMT");
            expect(result.requestId).toEqual("someId");
            expect(result.LiveChatVersion).toEqual(2);
        });

        it("getChatConfig should add headers property even when response headers missing date", async () => {
            const noDateResponse = {
                data: { requestId: "someId" },
                headers: { "content-type": "application/json" }
            };
            spyOn<any>(axios, "create").and.returnValue({
                async get(endpoint: any) {
                    return noDateResponse;
                }
            });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result: any = await sdk.getChatConfig("test-request-id");

            // Should add headers property but without date field
            expect(result.headers).toBeDefined();
            expect(result.headers.date).toBeUndefined();
            expect(result.requestId).toEqual("someId");
        });

        it("getChatConfig should handle undefined data property", async () => {
            const undefinedDataResponse = { data: undefined, headers: { date: "Mon, 12 May 2026 15:04:00 GMT" } };
            spyOn<any>(axios, "create").and.returnValue({
                async get(endpoint: any) {
                    return undefinedDataResponse;
                }
            });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = await sdk.getChatConfig("test-request-id");

            expect(result).toBeUndefined();
        });

        it("getChatConfig should handle number response without TypeError", async () => {
            // Edge case: backend returns number instead of object
            const numberResponse = { data: 0, headers: { date: "Mon, 12 May 2026 15:04:00 GMT" } };
            spyOn<any>(axios, "create").and.returnValue({
                async get(endpoint: any) {
                    return numberResponse;
                }
            });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = await sdk.getChatConfig("test-request-id");

            expect(result).toEqual(0);
            expect((result as any).headers).toBeUndefined();
        });

        it("getChatConfig should handle boolean response without TypeError", async () => {
            // Edge case: backend returns boolean instead of object
            const booleanResponse = { data: false, headers: { date: "Mon, 12 May 2026 15:04:00 GMT" } };
            spyOn<any>(axios, "create").and.returnValue({
                async get(endpoint: any) {
                    return booleanResponse;
                }
            });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = await sdk.getChatConfig("test-request-id");

            expect(result).toEqual(false);
            expect((result as any).headers).toBeUndefined();
        });

        it("Test getLWIDetails method with pluggable telemetry", async () => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            await sdk.getLWIDetails("");
            expect(uuidvSpy).toHaveBeenCalled();
            expect(axios.create).toHaveBeenCalled();
            expect(axiosRetryHandler.axiosRetryHandlerWithNotFound).toHaveBeenCalled();
            expect(ocsdkLogger.log).toHaveBeenCalled();
        });

        it("Test getLWIDetails method without pluggable telemetry", async () => {
        spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
        spyOn(ocsdkLogger, "log").and.callFake(() => { });
        const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
        await sdk.getLWIDetails("");
        expect(uuidvSpy).toHaveBeenCalled();
        expect(axios.create).toHaveBeenCalled();

        expect(axiosRetryHandler.axiosRetryHandlerWithNotFound).toHaveBeenCalled();
        expect(ocsdkLogger.log).not.toHaveBeenCalled();
        });
    });

    describe("Test getLcwFcsDetails method", () => {
        it("Should return promise", async () => {
            spyOn<any>(axios, "create").and.returnValue({ get: jasmine.createSpy("get").and.callFake(() => Promise.resolve(dataMock)) });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            const result = await sdk.getLcwFcsDetails();
            expect(result).not.toBeUndefined();
            expect(axios.create).toHaveBeenCalled();
            expect(axiosRetryHandler.default).toHaveBeenCalled();
        });

        it("Should throw error when axiosInstance throws and error" , async () => {
            const axiosGetMockWithError = jasmine.createSpy("get").and.callFake(() => Promise.reject(AxiosError));
            spyOn<any>(axios, "create").and.returnValue({ get: axiosGetMockWithError });
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            try {
                await sdk.getLcwFcsDetails();
                fail("Should have thrown an error");
            } catch (error) {
                expect(ocsdkLogger.log).toHaveBeenCalled();
            }
        });
    });

    describe("Test getChatToken method", () => {

        it("Should throw error when retryCount is invalid value", async () => {
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            try {
                await sdk.getChatToken(requestId, {}, -1);
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.message).toEqual("Invalid currentRetryCount");
                expect(ocsdkLogger.log).toHaveBeenCalled();
            }
        });

        it("Should return promise", async () => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            const result = await sdk.getChatToken(requestId, {}, 0);
            expect(result).not.toBeUndefined();
            expect(uuidvSpy).not.toHaveBeenCalled();
            expect(axios.create).toHaveBeenCalled();
            expect(axiosRetryHandler.default).toHaveBeenCalled();
        });

        it("Should return promise with botId passed", async () => {

           const  ochannelConfigBot = {
                channelId: "lcw",
                orgId: "678",
                orgUrl: "SomeUrl",
                widgetId: "456",
            };
            
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            const sdk = new SDK(ochannelConfigBot as IOmnichannelConfiguration);
            const result = await sdk.getChatToken("123", {
                MsOcBotApplicationId: "botId"
            }, 0);
            expect(result).not.toBeUndefined();
            expect(uuidvSpy).not.toHaveBeenCalled();
            expect(axios.create).toHaveBeenCalled();
            expect(axiosRetryHandler.default).toHaveBeenCalled();
        });


        it("Should fail due to empty response", async () => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstEmptyMock);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            try {
                await sdk.getChatToken(requestId, {}, 0);
                fail("Should throw an error");
            } catch (error:any) {
                expect(error.message).toEqual("Empty data received from getChatToken");
            }
        });
    });

    describe("Empty 2xx settlement", () => {
        const bounded = async (promise: Promise<unknown>): Promise<unknown> => {
            let timeout: number | undefined;
            try {
                return await Promise.race([
                    promise,
                    new Promise<never>((_, reject) => {
                        timeout = window.setTimeout(() => reject(new Error("Promise did not settle")), 250);
                    })
                ]);
            } finally {
                window.clearTimeout(timeout);
            }
        };

        for (const method of ["getChatToken", "getAgentAvailability"] as const) {
            const failedEvent = method === "getChatToken"
                ? OCSDKTelemetryEvent.GETCHATTOKENFAILED
                : OCSDKTelemetryEvent.GETAGENTAVAILABILITYFAILED;
            const succeededEvent = method === "getChatToken"
                ? OCSDKTelemetryEvent.GETCHATTOKENSUCCEEDED
                : OCSDKTelemetryEvent.GETAGENTAVAILABILITYSUCCEEDED;

            for (const response of [
                { status: 200, data: "" },
                { status: 204, data: "" },
                { status: 200, data: null },
                { status: 204, data: undefined }
            ]) {
                it(`${method} rejects empty ${response.status} (${String(response.data)}) with status and FAILED telemetry`, async () => {
                    dataMock = { ...response, headers: {} };
                    spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
                    const logSpy = spyOn(ocsdkLogger, "log");
                    const sdk = new SDK(ochannelConfig, undefined, ocsdkLogger);

                    await bounded(sdk[method](requestId)).then(() => fail("Should reject"), (error: unknown) => {
                        expect(error instanceof Error).toBe(true);
                        expect(error).toEqual(jasmine.objectContaining({
                            message: `Empty data received from ${method}`,
                            response: { status: response.status }
                        }));
                    });

                    expect(axiosInstMock.calls.count()).toBe(1);
                    expect(logSpy.calls.allArgs().filter((args) => args[1] === failedEvent)).toEqual([
                        [LogLevel.ERROR, failedEvent, jasmine.objectContaining({ ResponseStatusCode: response.status }), jasmine.any(String)]
                    ]);
                    expect(logSpy.calls.allArgs().some((args) => args[1] === succeededEvent)).toBe(false);
                });
            }

            it(`${method} preserves valid data and SUCCEEDED telemetry`, async () => {
                const data = method === "getChatToken" ? { Token: "synthetic-token" } : { AgentAvailability: true };
                dataMock = { status: 200, data, headers: { authcodenonce: "synthetic-nonce" } };
                spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
                const logSpy = spyOn(ocsdkLogger, "log");
                const sdk = new SDK(ochannelConfig, undefined, ocsdkLogger);

                expect(await bounded(sdk[method](requestId))).toBe(data);
                if (method === "getChatToken") {
                    expect(data).toEqual(jasmine.objectContaining({ requestId }));
                }
                expect(logSpy.calls.allArgs().some((args) => args[1] === succeededEvent)).toBe(true);
                expect(logSpy.calls.allArgs().some((args) => args[1] === failedEvent)).toBe(false);
            });

            for (const originalError of [
                Object.assign(new Error("Synthetic server error"), { response: { status: 503 } }),
                new Error("Synthetic network error")
            ]) {
                it(`${method} preserves the original ${originalError.message}`, async () => {
                    const axiosInstance = jasmine.createSpy("axiosInstance").and.returnValue(Promise.reject(originalError));
                    spyOn<any>(axios, "create").and.returnValue(axiosInstance);
                    const sdk = new SDK(ochannelConfig);

                    await bounded(sdk[method](requestId)).then(() => fail("Should reject"), (error: unknown) => {
                        expect(error).toBe(originalError);
                    });
                });
            }
        }

        for (const data of ["", null, undefined]) {
            it(`getChatToken preserves the original 204 reconnect response (${String(data)})`, async () => {
                dataMock = { status: 204, data, headers: { authcodenonce: "synthetic-nonce" } };
                spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
                const sdk = new SDK(ochannelConfig);

                await bounded(sdk.getChatToken(requestId, { reconnectId: "synthetic-reconnect" })).then(
                    () => fail("Should reject"),
                    (error: unknown) => expect(error).toBe(dataMock)
                );
                expect(axiosInstMock.calls.count()).toBe(1);
            });
        }

        it("getChatToken does not treat an empty 200 as reconnect redirection", async () => {
            dataMock = { status: 200, data: "", headers: {} };
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            const sdk = new SDK(ochannelConfig);

            await expectAsync(bounded(sdk.getChatToken(requestId, { reconnectId: "synthetic-reconnect" })))
                .toBeRejectedWith(jasmine.objectContaining({ response: { status: 200 } }));
        });
    });

    describe("Test getReconnectableChats method", () => {

        it("Should reject when axiosInstance throws an error", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithError);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.getReconnectableChats({ authenticatedUserToken : "Token" } as IReconnectableChatsParams);
            result.then(() => {}, () => {
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });

        it("Should return promise", async () => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            const result = await sdk.getReconnectableChats({ authenticatedUserToken : "Token"} as IReconnectableChatsParams);
            expect(result).not.toBeUndefined();
            expect(uuidvSpy).not.toHaveBeenCalled();
            expect(axios.create).toHaveBeenCalled();
        });
    });

    describe("Test getReconnectAvailability method", () => {

        it("Should reject when axiosInstance throws an error", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithError);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.getReconnectAvailability("reconnectId");
            result.then(() => {}, () => {
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });

        it("Should return promise", async () => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            const result = await sdk.getReconnectAvailability("reconnectId");
            expect(result).not.toBeUndefined();
            expect(uuidvSpy).not.toHaveBeenCalled();
            expect(axios.create).toHaveBeenCalled();
        });
    });

    describe("Test sessionInit method", () => {

        let sessionInitOpt: any;
        let locationInfo: any;
        let browserName: any;
        let deviceType: any;
        let osType: any;
        const HTTPTimeOutErrorMessage = SDKError.ClientHTTPTimeoutErrorName + ": " + SDKError.ClientHTTPTimeoutErrorMessage;


        beforeEach(() => {
            locationInfo = { latitude: "1", longitude: "2" };
            browserName = "browser";
            deviceType = "devicetype";
            osType = "ostype";
            sessionInitOpt = {
                authenticatedUserToken: "token",
                initContext: {},
                getContext: true
            };
            spyOn<any>(LocationInfo, "getLocationInfo").and.returnValue(locationInfo);
            spyOn<any>(BrowserInfo, "getBrowserName").and.returnValue(browserName);
            spyOn<any>(DeviceInfo, "getDeviceType").and.returnValue(deviceType);
            spyOn<any>(OSInfo, "getOsType").and.returnValue(osType);
        });

        it("Should reject when locale is not valid", (done) => {
            sessionInitOpt.initContext = { locale: "asxasxsax" };
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.sessionInit(requestId, sessionInitOpt as ISessionInitOptionalParams);
            expect(axios.create).toHaveBeenCalled();
            result.then(() => {}, (error) => {
                expect(OSInfo.getOsType).toHaveBeenCalled();
                expect(DeviceInfo.getDeviceType).toHaveBeenCalled();
                expect(axiosRetryHandler.default).toHaveBeenCalled();
                expect(BrowserInfo.getBrowserName).toHaveBeenCalled();
                expect(axiosRetryHandler.default).toHaveBeenCalled();
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });

        it("Should return promise resolve", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            const result = sdk.sessionInit(requestId, sessionInitOpt as ISessionInitOptionalParams);
            result.then(() => {
                expect(axiosInstMock).toHaveBeenCalled();
                done();
            });
        });

        it("Should reject when axiosInstance throws an error", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithError);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.sessionInit(requestId, sessionInitOpt as ISessionInitOptionalParams);
            result.then(() => {}, () => {
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });
    });


    describe("Test create conversation method", () => {

        let sessionInitOpt: any;
        let locationInfo: any;
        let browserName: any;
        let deviceType: any;
        let osType: any;
        const HTTPTimeOutErrorMessage = SDKError.ClientHTTPTimeoutErrorName + ": " + SDKError.ClientHTTPTimeoutErrorMessage;


        beforeEach(() => {
            locationInfo = { latitude: "1", longitude: "2" };
            browserName = "browser";
            deviceType = "devicetype";
            osType = "ostype";
            sessionInitOpt = {
                authenticatedUserToken: "token",
                initContext: {},
                getContext: true
            };
            spyOn<any>(LocationInfo, "getLocationInfo").and.returnValue(locationInfo);
            spyOn<any>(BrowserInfo, "getBrowserName").and.returnValue(browserName);
            spyOn<any>(DeviceInfo, "getDeviceType").and.returnValue(deviceType);
            spyOn<any>(OSInfo, "getOsType").and.returnValue(osType);
        });

        it("Should reject when locale is not valid", (done) => {
            sessionInitOpt.initContext = { locale: "asxasxsax" };
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.createConversation(requestId, sessionInitOpt as ISessionInitOptionalParams);
            expect(axios.create).toHaveBeenCalled();
            result.then(() => {}, (error) => {
                expect(OSInfo.getOsType).toHaveBeenCalled();
                expect(DeviceInfo.getDeviceType).toHaveBeenCalled();
                expect(axiosRetryHandler.default).toHaveBeenCalled();
                expect(BrowserInfo.getBrowserName).toHaveBeenCalled();
                expect(axiosRetryHandler.default).toHaveBeenCalled();
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });

        it("Should return promise resolve", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            const result = sdk.createConversation(requestId, sessionInitOpt as ISessionInitOptionalParams);
            result.then(() => {
                expect(axiosInstMock).toHaveBeenCalled();
                done();
            });
        });

        it("Should reject when axiosInstance throws an error", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithError);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.createConversation(requestId, sessionInitOpt as ISessionInitOptionalParams);
            result.then(() => {}, () => {
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });
    });

    describe("Get Agent Availabilty method", ()=> {

        let getQueueAvailabilityOpt: any;
        let locationInfo: any;
        let browserName: any;
        let deviceType: any;
        let osType: any;

        beforeEach(() => {
            locationInfo = { latitude: "1", longitude: "2" };
            browserName = "browser";
            deviceType = "devicetype";
            osType = "ostype";
            getQueueAvailabilityOpt = {
                authenticatedUserToken: "token",
                initContext: {},
                getContext: true
            };
            spyOn<any>(LocationInfo, "getLocationInfo").and.returnValue(locationInfo);
            spyOn<any>(BrowserInfo, "getBrowserName").and.returnValue(browserName);
            spyOn<any>(DeviceInfo, "getDeviceType").and.returnValue(deviceType);
            spyOn<any>(OSInfo, "getOsType").and.returnValue(osType);
        });

        it("Should reject when locale is not valid", (done) => {
            getQueueAvailabilityOpt.initContext = { locale: "asxasxsax" };
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.getAgentAvailability(requestId, getQueueAvailabilityOpt as IGetQueueAvailabilityOptionalParams);
            expect(axios.create).toHaveBeenCalled();
            result.then(() => {}, (error) => {
                expect(OSInfo.getOsType).toHaveBeenCalled();
                expect(DeviceInfo.getDeviceType).toHaveBeenCalled();
                expect(axiosRetryHandler.default).toHaveBeenCalled();
                expect(BrowserInfo.getBrowserName).toHaveBeenCalled();
                expect(axiosRetryHandler.default).toHaveBeenCalled();
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });

        it("Should return promise resolve", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            const result = sdk.getAgentAvailability(requestId, getQueueAvailabilityOpt as ISessionInitOptionalParams);
            result.then(() => {
                expect(axiosInstMock).toHaveBeenCalled();
                done();
            });
        });

        it("Should reject when axiosInstance throws an error", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithError);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.getAgentAvailability(requestId, getQueueAvailabilityOpt as ISessionInitOptionalParams);
            result.then(() => {}, () => {
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });
    })

    describe("Test sessionClose method", () => {

        const sessionInitOpt = {
            authenticatedUserToken: "asdas"
        };

        it("Should return promise", () => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.sessionClose(requestId, sessionInitOpt as ISessionCloseOptionalParams);
            expect(axios.create).toHaveBeenCalled();
            expect(axiosRetryHandler.default).toHaveBeenCalled();
            expect(result).not.toBeUndefined();
            expect(ocsdkLogger.log).toHaveBeenCalled();
        });

        it("Should return promise resolve", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            const result = sdk.sessionClose(requestId, sessionInitOpt as ISessionCloseOptionalParams);
            result.then(() => {
                expect(axiosInstMock).toHaveBeenCalled();
                done();
            });
        });

        it("Should reject when axiosInstance throws an error", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithError);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.sessionClose(requestId, sessionInitOpt as ISessionCloseOptionalParams);
            result.then(() => {}, () => {
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });
    });

    describe("Test submitPostChatResponse method", () => {

        const sessionInitOpt = {
            authenticatedUserToken: "asdas"
        };

        it("Should return promise", () => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.submitPostChatResponse(requestId, sessionInitOpt as ISubmitPostChatResponseOptionalParams);
            expect(axios.create).toHaveBeenCalled();
            expect(axiosRetryHandler.default).toHaveBeenCalled();
            expect(result).not.toBeUndefined();
            expect(ocsdkLogger.log).toHaveBeenCalled();
        });

        it("Should return promise resolve", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            const result = sdk.submitPostChatResponse(requestId, sessionInitOpt as ISubmitPostChatResponseOptionalParams);
            result.then(() => {
                expect(axiosInstMock).toHaveBeenCalled();
                done();
            });
        });

        it("Should reject when axiosInstance throws an error", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithError);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.submitPostChatResponse(requestId, sessionInitOpt as ISubmitPostChatResponseOptionalParams);
            result.then(() => {}, () => {
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });
    });

  describe("Test GetSurveyInviteLink method", () => {

    const sessionInitOpt = {
      authenticatedUserToken: "asdas"
    };

    it("Should return promise", () => {
      spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
      spyOn(ocsdkLogger, "log").and.callFake(() => { });
      const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
      const result = sdk.getSurveyInviteLink(requestId, sessionInitOpt as IGetSurveyInviteLinkOptionalParams);
      expect(axios.create).toHaveBeenCalled();
      expect(axiosRetryHandler.default).toHaveBeenCalled();
      expect(result).not.toBeUndefined();
      expect(ocsdkLogger.log).toHaveBeenCalled();
    });

    it("Should return promise resolve", (done) => {
      spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
      const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
      const result = sdk.getSurveyInviteLink(requestId, sessionInitOpt as IGetSurveyInviteLinkOptionalParams);
      result.then(() => {
        expect(axiosInstMock).toHaveBeenCalled();
        done();
      });
    });

    it("Should reject when axiosInstance throws an error", (done) => {
      spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithError);
      spyOn(ocsdkLogger, "log").and.callFake(() => { });
      const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
      const result = sdk.getSurveyInviteLink(requestId, sessionInitOpt as IGetSurveyInviteLinkOptionalParams);
      result.then(() => { }, () => {
        expect(ocsdkLogger.log).toHaveBeenCalled();
        done();
      });
    });
  });

    describe("Test getChatTranscripts method", () => {
        const coolId = "coolId";
        const sessionInitOpt = {
            authenticatedUserToken: "asdas"
        };

        it("Should return promise", () => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.getChatTranscripts(requestId, coolId, coolId, sessionInitOpt as IGetChatTranscriptsOptionalParams);
            expect(axios.create).toHaveBeenCalled();
            expect(axiosRetryHandler.default).toHaveBeenCalled();
            expect(result).not.toBeUndefined();
            expect(ocsdkLogger.log).toHaveBeenCalled();
        });

        it("Should return promise resolve", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            const result = sdk.getChatTranscripts(requestId, coolId, coolId, sessionInitOpt as IGetChatTranscriptsOptionalParams);
            result.then((response: any) => {
                expect(axiosInstMock).toHaveBeenCalled();
                expect(response).toEqual(dataMock.data);
                done();
            });
        });

        it("Should reject when axiosInstance throws an error", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithError);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.getChatTranscripts(requestId, coolId, coolId, sessionInitOpt as IGetChatTranscriptsOptionalParams);
            result.then(() => {}, (error) => {
                expect(error).toEqual(AxiosError);
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });
    });

    describe("Test makeSecondaryChannelEventRequests method", () => {

        const secondaryChannelEventOpt = {
            authenticatedUserToken: "asdas"
        };

        const requestBody = { body: "dummy" }

        it("Should return promise", () => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.makeSecondaryChannelEventRequest(requestId, requestBody, secondaryChannelEventOpt as ISecondaryChannelEventOptionalParams);
            expect(axios.create).toHaveBeenCalled();
            expect(axiosRetryHandler.default).toHaveBeenCalled();
            expect(result).not.toBeUndefined();
            expect(ocsdkLogger.log).toHaveBeenCalled();
        });

        it("Should return promise resolve", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            const result = sdk.makeSecondaryChannelEventRequest(requestId, requestBody, secondaryChannelEventOpt as ISecondaryChannelEventOptionalParams);
            result.then(() => {
                expect(axiosInstMock).toHaveBeenCalled();
                done();
            });
        });

        it("Should reject when axiosInstance throws an error", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithError);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.makeSecondaryChannelEventRequest(requestId, requestBody, secondaryChannelEventOpt as ISecondaryChannelEventOptionalParams);
            result.then(() => {}, () => {
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });
    });

    describe("Test validateAuthChatRecord method", () => {

        const validateAuthChatRecordOptionalParams = {
            authenticatedUserToken: "asdas",
            chatId: "chatId"
        };

        it("Should return promise when auth chat exists", (done) => {
            const dataMockValid = { data: { authChatExist: true }, headers: {"transaction-id": "tid"} };
            const axiosInstMockValid = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve(dataMockValid));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockValid);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.validateAuthChatRecord(requestId, validateAuthChatRecordOptionalParams as IValidateAuthChatRecordOptionalParams);
            result.then(() => {
                expect(axiosInstMockValid).toHaveBeenCalled();
                done();
            }).catch(() => {
                throw Error("Promise should resolve");
            });
        });

        it("Should return promise reject when auth chat does not exist", (done) => {
            const dataMockInvalid = { data: { authChatExist: false }, headers: {"transaction-id": "tid"} };
            const axiosInstMockInvalid = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve(dataMockInvalid));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockInvalid);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            const result = sdk.validateAuthChatRecord(requestId, validateAuthChatRecordOptionalParams as IValidateAuthChatRecordOptionalParams);
            result.then(() => {
                fail("Promise should reject");
            }).catch(() => {
                expect(axiosInstMockInvalid).toHaveBeenCalled();
                done();
            });
        });

        it("Should reject when axiosInstance throws an error", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithError);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.validateAuthChatRecord(requestId, validateAuthChatRecordOptionalParams as IValidateAuthChatRecordOptionalParams);
            result.then(() => {}, () => {
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });
    });

    describe("Test sendtypingindicator method", () => {
        it("Should return promise resolve", (done) => {
            const currentLiveChatVersion = 2;
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            const result = sdk.sendTypingIndicator(requestId, currentLiveChatVersion);
            result.then(() => {
                expect(axiosInstMock).toHaveBeenCalled();
                done();
            });
        });

        it("Should reject when axiosInstance throws an error", (done) => {
            const currentLiveChatVersion = 2;
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithError);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            const result = sdk.sendTypingIndicator(requestId, currentLiveChatVersion);
            result.then(() => {}, () => {
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });
    });

    describe("Test getPersistentChatHistory method", () => {

        const getPersistentChatHistoryOptionalParams = {
            authenticatedUserToken: "validToken",
            pageSize: 10,
            pageToken: "nextPageToken"
        };

        it("Should return promise with chat history data", (done) => {
            const mockHistoryData = {
                conversations: [
                    { id: "conv1", messages: ["msg1", "msg2"] },
                    { id: "conv2", messages: ["msg3", "msg4"] }
                ],
                nextPageToken: "nextToken"
            };
            const dataMockValid = {
                data: mockHistoryData,
                headers: { "transaction-id": "tid" }
            };
            const axiosInstMockValid = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve(dataMockValid));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockValid);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);

            const result = sdk.getPersistentChatHistory(requestId, getPersistentChatHistoryOptionalParams);
            result.then((data) => {
                expect(axiosInstMockValid).toHaveBeenCalled();
                expect(data).toEqual(mockHistoryData);
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            }).catch(() => {
                fail("Promise should resolve");
            });
        });

        it("Should reject when authenticatedUserToken is missing", (done) => {
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            
            const result = sdk.getPersistentChatHistory(requestId, {});
            result.then(() => {
                fail("Promise should reject");
            }).catch((error) => {
                expect(error.message).toContain("Authenticated user token is required");
                done();
            });
        });

        it("Should include pageSize in query parameters when provided", (done) => {
            const dataMockValid = {
                data: { conversations: [] },
                headers: { "transaction-id": "tid" }
            };
            const axiosInstMockValid = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve(dataMockValid));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockValid);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            
            const result = sdk.getPersistentChatHistory(requestId, {
                authenticatedUserToken: "token",
                pageSize: 25
            });
            
            result.then(() => {
                expect(axiosInstMockValid).toHaveBeenCalled();
                const callArgs = axiosInstMockValid.calls.mostRecent().args[0];
                expect(callArgs.params).toEqual({ pageSize: "25" });
                done();
            });
        });

        it("Should include PageToken in headers when provided", (done) => {
            const dataMockValid = {
                data: { conversations: [] },
                headers: { "transaction-id": "tid" }
            };
            const axiosInstMockValid = jasmine.createSpy("axiosInstance").and.returnValue(Promise.resolve(dataMockValid));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockValid);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            
            const result = sdk.getPersistentChatHistory(requestId, {
                authenticatedUserToken: "token",
                pageToken: "myPageToken"
            });
            
            result.then(() => {
                expect(axiosInstMockValid).toHaveBeenCalled();
                const callArgs = axiosInstMockValid.calls.mostRecent().args[0];
                expect(callArgs.headers["PageToken"]).toBe("myPageToken");
                done();
            });
        });

        it("Should reject when axiosInstance throws an error", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithError);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            
            const result = sdk.getPersistentChatHistory(requestId, getPersistentChatHistoryOptionalParams);
            result.then(() => {
                fail("Promise should reject");
            }, () => {
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });

        it("Should use correct endpoint path", (done) => {
            const dataMockValid = {
                data: { conversations: [] },
                headers: { "transaction-id": "tid" }
            };
            const axiosInstMockValid = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve(dataMockValid));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockValid);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            
            const result = sdk.getPersistentChatHistory(requestId, getPersistentChatHistoryOptionalParams);
            result.then(() => {
                expect(axiosInstMockValid).toHaveBeenCalled();
                const callArgs = axiosInstMockValid.calls.mostRecent().args[0];
                expect(callArgs.url).toContain("/livechatconnector/auth/organization/NotBadId/widgetapp/IdId/conversation/history");
                done();
            });
        });
    });

    describe("Test timeout for all requests", () => {
        let defaultOpt: any;
        let sdk: any;
        let requestBody: any;
        let originalTimeout:number;
        let mock: MockAdapter;
        const HTTPTimeOutErrorMessage = `${SDKError.ClientHTTPTimeoutErrorName}: ${SDKError.ClientHTTPTimeoutErrorMessage}`;

        beforeEach(() => {
            originalTimeout = jasmine.DEFAULT_TIMEOUT_INTERVAL;
            jasmine.DEFAULT_TIMEOUT_INTERVAL = 60000;   //set the environment variable
            defaultOpt = {
                authenticatedUserToken: "token",
                initContext: {},
                getContext: false,
                chatId: "chatId"
            };
            sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            mock = new MockAdapter(axios);
            requestBody = { body: "dummy" }
        });

        it("getChatConfig timeout test", async () => {
            try {
                mock.onGet(/.*/).timeout();
                await sdk.getChatConfig("");
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.code).toEqual("ECONNABORTED");
                expect(error.message).toContain("timeout");            }
        });

        it("getChatToken timeout test", async () => {
            try {
                mock.onGet(/.*/).timeout();
                await sdk.getChatToken(requestId, {}, 0);
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.message).toEqual(HTTPTimeOutErrorMessage);
            }
        });

        it("getReconnectableChats timeout test", async () => {
            try {
                mock.onGet(/.*/).timeout();
                await sdk.getReconnectableChats({ authenticatedUserToken : "Token"} as IReconnectableChatsParams);
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.message).toEqual(HTTPTimeOutErrorMessage);
            }
        });

        it("getReconnectAvailability timeout test", async () => {
            try {
                mock.onGet(/.*/).timeout();
                await sdk.getReconnectAvailability("reconnectId");
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.message).toEqual(HTTPTimeOutErrorMessage);
            }
        });

        it("sessionInit timeout test", async () => {
            try {
                mock.onPost(/.*/).timeout();

                await sdk.sessionInit(requestId, defaultOpt as ISessionInitOptionalParams);
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.message).toEqual(HTTPTimeOutErrorMessage);
            }
        });

        it("getAgentAvailability timeout test", async () => {
            try {
                mock.onPost(/.*/).timeout();
                await sdk.getAgentAvailability(requestId, defaultOpt as ISessionInitOptionalParams);
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.message).toEqual(HTTPTimeOutErrorMessage);
            }
        });

        it("sessionClose timeout test", async () => {
            try {
                mock.onPost(/.*/).timeout();

                await sdk.sessionClose(requestId, defaultOpt as ISessionCloseOptionalParams);
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.message).toEqual(HTTPTimeOutErrorMessage);
            }
        });

        it("submitPostChatResponse timeout test", async () => {
            try {
                mock.onPost(/.*/).timeout();

                await sdk.submitPostChatResponse(requestId, defaultOpt as ISubmitPostChatResponseOptionalParams);
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.message).toEqual(HTTPTimeOutErrorMessage);
            }
        });

        it("getSurveyInviteLink timeout test", async () => {
            
            try {
                mock.onPost(/.*/).timeout();
                await sdk.getSurveyInviteLink(requestId, defaultOpt as IGetSurveyInviteLinkOptionalParams);
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.message).toEqual(HTTPTimeOutErrorMessage);
            }
        });

        it("getChatTranscripts timeout test", async () => {
            try {
                mock.onGet(/.*/).timeout();
                await sdk.getChatTranscripts(requestId, "coolId", "coolId", defaultOpt as IGetChatTranscriptsOptionalParams);
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.message).toEqual(HTTPTimeOutErrorMessage);
            }
        });

        it("makeSecondaryChannelEventRequest timeout test", async () => {
            try {
                mock.onPost(/.*/).timeout();
                await sdk.makeSecondaryChannelEventRequest(requestId, requestBody, defaultOpt as ISecondaryChannelEventOptionalParams);
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.message).toEqual(HTTPTimeOutErrorMessage);
            }
        });

        it("validateAuthChatRecord timeout test", async () => {
            try {
                mock.onGet(/.*/).timeout();
                await sdk.validateAuthChatRecord(requestId, defaultOpt as IValidateAuthChatRecordOptionalParams);
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.message).toEqual(HTTPTimeOutErrorMessage);
            }
        });

        it("getPersistentChatHistory timeout test", async () => {
            try {
                mock.onGet(/.*/).timeout();
                await sdk.getPersistentChatHistory(requestId, defaultOpt as IGetPersistentChatHistoryOptionalParams);
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.message).toEqual(HTTPTimeOutErrorMessage);
            }
        });

        it("midConversationAuthenticateChat timeout test", async () => {
            try {
                mock.onPost(/.*/).timeout();
                await sdk.midConversationAuthenticateChat(requestId, {
                    chatId: "testChatId",
                    authenticatedUserToken: "testToken"
                });
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.message).toEqual(HTTPTimeOutErrorMessage);
            }
        });

        afterEach(() => {
            mock.restore();
            jasmine.DEFAULT_TIMEOUT_INTERVAL = originalTimeout;   //remove environment variable 
        });
    });

    describe("Test midConversationAuthenticateChat method", () => {
        const chatId = "testChatId";
        const authenticatedUserToken = "testAuthToken";

        it("Should throw error when chatId is missing", async () => {
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            try {
                await sdk.midConversationAuthenticateChat(requestId, {
                    chatId: "",
                    authenticatedUserToken: authenticatedUserToken
                });
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.message).toEqual("chatId and authenticatedUserToken are required");
            }
        });

        it("Should throw error when authenticatedUserToken is missing", async () => {
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            try {
                await sdk.midConversationAuthenticateChat(requestId, {
                    chatId: chatId,
                    authenticatedUserToken: ""
                });
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.message).toEqual("chatId and authenticatedUserToken are required");
            }
        });

        it("Should throw error when both chatId and authenticatedUserToken are missing", async () => {
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            try {
                await sdk.midConversationAuthenticateChat(requestId, {
                    chatId: "",
                    authenticatedUserToken: ""
                });
                fail("Should throw an error");
            } catch (error: any) {
                expect(error.message).toEqual("chatId and authenticatedUserToken are required");
            }
        });

        it("Should return promise resolve on successful authentication", (done) => {
            const dataMockSuccess = { data: {}, headers: { "transaction-id": "tid" } };
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.returnValue(dataMockSuccess);
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = sdk.midConversationAuthenticateChat(requestId, {
                chatId: chatId,
                authenticatedUserToken: authenticatedUserToken
            });

            result.then(() => {
                expect(axiosInstMockSuccess).toHaveBeenCalled();
                expect(axios.create).toHaveBeenCalled();
                expect(axiosRetryHandler.default).toHaveBeenCalled();
                done();
            });
        });

        it("Should call logger on successful authentication", (done) => {
            const dataMockSuccess = { data: {}, headers: { "transaction-id": "tid" } };
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.returnValue(dataMockSuccess);
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);

            const result = sdk.midConversationAuthenticateChat(requestId, {
                chatId: chatId,
                authenticatedUserToken: authenticatedUserToken
            });

            result.then(() => {
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });

        it("Should reject when axiosInstance throws an error", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithError);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);

            const result = sdk.midConversationAuthenticateChat(requestId, {
                chatId: chatId,
                authenticatedUserToken: authenticatedUserToken
            });

            result.then(() => {
                fail("Promise should reject");
            }, () => {
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });

        it("Should update sessionId from response headers", (done) => {
            const mockSessionId = "mock-session-id-123";
            const dataMockWithSessionId = { 
                data: {}, 
                headers: { 
                    "transaction-id": "tid",
                    "oc-sessionid": mockSessionId
                } 
            };
            const axiosInstMockWithSessionId = jasmine.createSpy("axiosInstance").and.returnValue(dataMockWithSessionId);
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithSessionId);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = sdk.midConversationAuthenticateChat(requestId, {
                chatId: chatId,
                authenticatedUserToken: authenticatedUserToken
            });

            result.then(() => {
                expect(sdk.sessionId).toEqual(mockSessionId);
                done();
            });
        });

        it("Should update authCodeNonce from response headers", (done) => {
            const mockAuthCodeNonce = "new-auth-code-nonce";
            const dataMockWithNonce = { 
                data: {}, 
                headers: { 
                    "transaction-id": "tid",
                    "authcodenonce": mockAuthCodeNonce
                } 
            };
            const axiosInstMockWithNonce = jasmine.createSpy("axiosInstance").and.returnValue(dataMockWithNonce);
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithNonce);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = sdk.midConversationAuthenticateChat(requestId, {
                chatId: chatId,
                authenticatedUserToken: authenticatedUserToken
            });

            result.then(() => {
                expect((sdk as any).configuration.authCodeNonce).toEqual(mockAuthCodeNonce);
                done();
            });
        });

        it("Should use correct endpoint path", (done) => {
            const dataMockSuccess = { data: {}, headers: { "transaction-id": "tid" } };
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.returnValue(dataMockSuccess);
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = sdk.midConversationAuthenticateChat(requestId, {
                chatId: chatId,
                authenticatedUserToken: authenticatedUserToken
            });

            result.then(() => {
                expect(axiosInstMockSuccess).toHaveBeenCalled();
                const callArgs = axiosInstMockSuccess.calls.mostRecent().args[0];
                expect(callArgs.url).toContain(`/livechatconnector/auth/authenticateChat/${ochannelConfig.orgId}/${ochannelConfig.widgetId}/${chatId}/${requestId}`);
                expect(callArgs.url).toContain(`channelId=${ochannelConfig.channelId}`);
                done();
            });
        });

        it("Should include authenticatedUserToken in request headers", (done) => {
            const dataMockSuccess = { data: {}, headers: { "transaction-id": "tid" } };
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.returnValue(dataMockSuccess);
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = sdk.midConversationAuthenticateChat(requestId, {
                chatId: chatId,
                authenticatedUserToken: authenticatedUserToken
            });

            result.then(() => {
                const callArgs = axiosInstMockSuccess.calls.mostRecent().args[0];
                expect(callArgs.headers["AuthenticatedUserToken"]).toEqual(authenticatedUserToken);
                done();
            });
        });

        it("Should include authCodeNonce in request headers", (done) => {
            const dataMockSuccess = { data: {}, headers: { "transaction-id": "tid" } };
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.returnValue(dataMockSuccess);
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = sdk.midConversationAuthenticateChat(requestId, {
                chatId: chatId,
                authenticatedUserToken: authenticatedUserToken
            });

            result.then(() => {
                const callArgs = axiosInstMockSuccess.calls.mostRecent().args[0];
                expect(callArgs.headers["AuthCodeNonce"]).toBeDefined();
                done();
            });
        });

        it("Should use POST method", (done) => {
            const dataMockSuccess = { data: {}, headers: { "transaction-id": "tid" } };
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.returnValue(dataMockSuccess);
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = sdk.midConversationAuthenticateChat(requestId, {
                chatId: chatId,
                authenticatedUserToken: authenticatedUserToken
            });

            result.then(() => {
                const callArgs = axiosInstMockSuccess.calls.mostRecent().args[0];
                expect(callArgs.method).toEqual("POST");
                done();
            });
        });

        it("Should include channelId in request URL", (done) => {
            const dataMockSuccess = { data: {}, headers: { "transaction-id": "tid" } };
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.returnValue(dataMockSuccess);
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = sdk.midConversationAuthenticateChat(requestId, {
                chatId: chatId,
                authenticatedUserToken: authenticatedUserToken
            });

            result.then(() => {
                const callArgs = axiosInstMockSuccess.calls.mostRecent().args[0];
                expect(callArgs.url).toContain(`channelId=${ochannelConfig.channelId}`);
                done();
            });
        });
    });

    describe("Test getUnreadMessageCount method", () => {
        const authenticatedUserToken = "validAuthToken";

        it("Should use correct endpoint path", (done) => {
            const dataMockSuccess = { data: { unreadMessageCount: 3 }, headers: {} };
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve(dataMockSuccess));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = sdk.getUnreadMessageCount(authenticatedUserToken);
            result.then(() => {
                const callArgs = axiosInstMockSuccess.calls.mostRecent().args[0];
                expect(callArgs.url).toContain(`/livechatconnector/auth/organization/${ochannelConfig.orgId}/widgetapp/${ochannelConfig.widgetId}/unreadmessages`);
                done();
            });
        });

        it("Should return promise with unread message data", (done) => {
            const mockUnreadData = { unreadMessageCount: 3, mostRecentUnreadMessage: { id: "123", content: "Hello" } };
            const dataMockValid = { data: mockUnreadData, headers: {} };
            const axiosInstMockValid = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve(dataMockValid));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockValid);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);

            const result = sdk.getUnreadMessageCount(authenticatedUserToken);
            result.then((data) => {
                expect(axiosInstMockValid).toHaveBeenCalled();
                expect(data).toEqual(mockUnreadData);
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            }).catch(() => {
                fail("Promise should resolve");
            });
        });

        it("Should use GET method", (done) => {
            const dataMockSuccess = { data: { unreadMessageCount: 0 }, headers: {} };
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve(dataMockSuccess));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = sdk.getUnreadMessageCount(authenticatedUserToken);
            result.then(() => {
                const callArgs = axiosInstMockSuccess.calls.mostRecent().args[0];
                expect(callArgs.method).toEqual("GET");
                done();
            });
        });

        it("Should include authenticatedUserToken in request headers", (done) => {
            const dataMockSuccess = { data: { unreadMessageCount: 0 }, headers: {} };
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve(dataMockSuccess));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = sdk.getUnreadMessageCount(authenticatedUserToken);
            result.then(() => {
                const callArgs = axiosInstMockSuccess.calls.mostRecent().args[0];
                expect(callArgs.headers["AuthenticatedUserToken"]).toEqual(authenticatedUserToken);
                done();
            });
        });

        it("Should reject when axiosInstance throws an error", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithError);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);

            const result = sdk.getUnreadMessageCount(authenticatedUserToken);
            result.then(() => {
                fail("Promise should reject");
            }, () => {
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });
    });

    describe("Test sendReadReceipt method", () => {
        const authenticatedUserToken = "validAuthToken";
        const messageId = "1777185788167";

        it("Should use correct endpoint path", (done) => {
            const dataMockSuccess = { data: {}, headers: {} };
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve(dataMockSuccess));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = sdk.sendReadReceipt(requestId, messageId, authenticatedUserToken);
            result.then(() => {
                const callArgs = axiosInstMockSuccess.calls.mostRecent().args[0];
                expect(callArgs.url).toContain(`/livechatconnector/auth/organization/${ochannelConfig.orgId}/widgetapp/${ochannelConfig.widgetId}/conversations/${requestId}/readreceipt`);
                done();
            });
        });

        it("Should return promise resolve", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMock);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = sdk.sendReadReceipt(requestId, messageId, authenticatedUserToken);
            result.then(() => {
                expect(axiosInstMock).toHaveBeenCalled();
                done();
            });
        });

        it("Should use POST method", (done) => {
            const dataMockSuccess = { data: {}, headers: {} };
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve(dataMockSuccess));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = sdk.sendReadReceipt(requestId, messageId, authenticatedUserToken);
            result.then(() => {
                const callArgs = axiosInstMockSuccess.calls.mostRecent().args[0];
                expect(callArgs.method).toEqual("POST");
                done();
            });
        });

        it("Should include messageId in request body", (done) => {
            const dataMockSuccess = { data: {}, headers: {} };
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve(dataMockSuccess));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = sdk.sendReadReceipt(requestId, messageId, authenticatedUserToken);
            result.then(() => {
                const callArgs = axiosInstMockSuccess.calls.mostRecent().args[0];
                expect(callArgs.data).toEqual(JSON.stringify({ messageId }));
                done();
            });
        });

        it("Should include authenticatedUserToken in request headers", (done) => {
            const dataMockSuccess = { data: {}, headers: {} };
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve(dataMockSuccess));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            const result = sdk.sendReadReceipt(requestId, messageId, authenticatedUserToken);
            result.then(() => {
                const callArgs = axiosInstMockSuccess.calls.mostRecent().args[0];
                expect(callArgs.headers["AuthenticatedUserToken"]).toEqual(authenticatedUserToken);
                done();
            });
        });

        it("Should reject when axiosInstance throws an error", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithError);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);

            const result = sdk.sendReadReceipt(requestId, messageId, authenticatedUserToken);
            result.then(() => {
                fail("Promise should reject");
            }, () => {
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });
    });

    describe("Test renewChatToken method", () => {
        const renewResponse = { ChatId: "chatId", VisitorId: "visitorId", Token: "newToken", ExpiresOn: "2030-01-01T00:00:00Z", ExpiresIn: "86400", ACSEndpoint: "https://acs", VoiceVideoCallToken: { Token: "vvToken" } };

        it("Should call the unauthenticated endpoint with session and correlation headers", (done) => {
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve({ data: { ...renewResponse }, headers: {} }));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            (sdk as any).sessionId = "sessionId";

            sdk.renewChatToken(requestId).then(() => {
                const callArgs = axiosInstMockSuccess.calls.mostRecent().args[0];
                expect(callArgs.method).toEqual("GET");
                expect(callArgs.url).toEqual(`${ochannelConfig.orgUrl}/livechatconnector/v2/renewchattoken/${ochannelConfig.orgId}/${ochannelConfig.widgetId}/${requestId}`);
                expect(callArgs.params).toEqual({ channelId: ochannelConfig.channelId });
                expect(callArgs.headers[OmnichannelHTTPHeaders.ocSessionId]).toEqual("sessionId");
                expect(callArgs.headers[OmnichannelHTTPHeaders.correlationId]).toEqual(requestId);
                expect(callArgs.timeout).toEqual(15000);
                done();
            }, () => fail("Promise should resolve"));
        });

        it("Should log only that a session id was sent, never its value", (done) => {
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve({ data: { ...renewResponse }, headers: {} }));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            (sdk as any).sessionId = "session-secret";

            sdk.renewChatToken(requestId).then(() => {
                const logged = (ocsdkLogger.log as jasmine.Spy).calls.mostRecent().args[2];
                expect(logged.RequestHeaders[OmnichannelHTTPHeaders.ocSessionId]).toEqual(Constants.hiddenContentPlaceholder);
                expect(JSON.stringify(logged)).not.toContain("session-secret");
                expect(axiosInstMockSuccess.calls.mostRecent().args[0].headers[OmnichannelHTTPHeaders.ocSessionId]).toEqual("session-secret");
                done();
            }, () => fail("Promise should resolve"));
        });

        it("Should not log the session id value when renewal fails", (done) => {
            const axiosInstMockWithError = jasmine.createSpy("axiosInstance").and.callFake((config: any) => Promise.reject({
                isAxiosError: true,
                config: { headers: { ...config.headers } },
                response: { status: 401, headers: { "oc-sessionid": "session-secret" }, config: { headers: { ...config.headers } } }
            }));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockWithError);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
            (sdk as any).sessionId = "session-secret";

            sdk.renewChatToken(requestId).then(() => fail("Promise should reject"), () => {
                const calls = (ocsdkLogger.log as jasmine.Spy).calls.all();
                expect(calls.length).toBeGreaterThan(0);
                calls.forEach((call) => expect(JSON.stringify(call.args[2])).not.toContain("session-secret"));
                done();
            });
        });

        it("Should call the authenticated endpoint with the authenticated user token", (done) => {
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve({ data: { ...renewResponse }, headers: {} }));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            sdk.renewChatToken(requestId, { authenticatedUserToken: "authToken" }).then(() => {
                const callArgs = axiosInstMockSuccess.calls.mostRecent().args[0];
                expect(callArgs.url).toEqual(`${ochannelConfig.orgUrl}/livechatconnector/v2/auth/renewchattoken/${ochannelConfig.orgId}/${ochannelConfig.widgetId}/${requestId}`);
                expect(callArgs.headers["AuthenticatedUserToken"]).toEqual("authToken");
                done();
            }, () => fail("Promise should resolve"));
        });

        it("Should not mutate the shared default headers", (done) => {
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve({ data: { ...renewResponse }, headers: {} }));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            const defaultHeadersBefore = { ...Constants.defaultHeaders };
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            sdk.renewChatToken(requestId, { authenticatedUserToken: "authToken" }).then(() => {
                expect(Constants.defaultHeaders).toEqual(defaultHeadersBefore);
                done();
            }, () => fail("Promise should resolve"));
        });

        it("Should resolve the renewed token with the requestId", (done) => {
            const axiosInstMockSuccess = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.resolve({ data: { ...renewResponse }, headers: {} }));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockSuccess);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);

            sdk.renewChatToken(requestId).then((data) => {
                expect(data).toEqual({ ...renewResponse, requestId } as any);
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            }, () => fail("Promise should resolve"));
        });

        it("Should reject when the response has no token", (done) => {
            spyOn<any>(axios, "create").and.returnValue(axiosInstEmptyMock);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            sdk.renewChatToken(requestId).then(() => fail("Promise should reject"), (error) => {
                expect(error.message).toEqual("Invalid data received from renewChatToken");
                done();
            });
        });

        it("Should reject when the API is not available", (done) => {
            const notFoundError = new Error("Not Found");
            (notFoundError as any).response = { status: 404 };
            const axiosInstMockNotFound = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.reject(notFoundError));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockNotFound);
            spyOn(ocsdkLogger, "log").and.callFake(() => { });
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);

            sdk.renewChatToken(requestId).then(() => fail("Promise should reject"), (error) => {
                expect(error).toBe(notFoundError);
                expect(ocsdkLogger.log).toHaveBeenCalled();
                done();
            });
        });

        it("Should reject with the timeout error message on timeout", (done) => {
            const timeoutError = new Error("timeout");
            (timeoutError as any).isAxiosError = true;
            (timeoutError as any).code = "ECONNABORTED";
            const axiosInstMockTimeout = jasmine.createSpy("axiosInstance").and.callFake(() => Promise.reject(timeoutError));
            spyOn<any>(axios, "create").and.returnValue(axiosInstMockTimeout);
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);

            sdk.renewChatToken(requestId).then(() => fail("Promise should reject"), (error) => {
                expect(error.message).toEqual((sdk as any).HTTPTimeOutErrorMessage);
                done();
            });
        });

        it("Should throw when requestId is missing", async () => {
            const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
            await expectAsync(sdk.renewChatToken("")).toBeRejectedWithError("Invalid requestId");
        });

        describe("with per-call retry limits and real scheduling", () => {
            const timers = new Set<number>();

            beforeEach(() => {
                (axiosRetryHandler.default as jasmine.Spy).and.callThrough();
                spyOn(Math, "random").and.returnValue(0);
            });

            afterEach(() => {
                timers.forEach((timer) => window.clearTimeout(timer));
                timers.clear();
            });

            const installTransport = (adapter: AxiosAdapter): void => {
                const create = axios.create.bind(axios);
                spyOn(axios, "create").and.callFake(() => create({ adapter }));
            };

            const serviceError = (config: InternalAxiosRequestConfig): AxiosRequestError =>
                new AxiosRequestError("Service unavailable", AxiosRequestError.ERR_BAD_RESPONSE, config, undefined, {
                    status: 503,
                    statusText: "Service Unavailable",
                    data: {},
                    headers: new AxiosHeaders({ "x-renewal": "preserved" }),
                    config
                });

            const retryConfiguration = (retries: number, wait: number): ISDKConfiguration => ({
                maxRequestRetriesOnFailure: retries,
                waitTimeBetweenRetriesConfig: { renewChatToken: wait }
            } as ISDKConfiguration);

            [503, undefined].forEach((status) => {
                it(`Should make one request and preserve the original ${status ?? "network"} error with maxRetries zero`, async () => {
                    const errors: AxiosRequestError[] = [];
                    installTransport((config) => {
                        const error = status ? serviceError(config) :
                            new AxiosRequestError("Network Error", AxiosRequestError.ERR_NETWORK, config);
                        errors.push(error);
                        return Promise.reject(error);
                    });
                    const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, retryConfiguration(2, 0));
                    const options = { maxRetries: 0, authenticatedUserToken: undefined };
                    let caught: unknown;

                    try {
                        await sdk.renewChatToken(requestId, options);
                        fail("Renewal should reject");
                    } catch (error) {
                        caught = error;
                    }

                    expect(errors.length).toBe(1);
                    expect(caught).toBe(errors[0]);
                    expect(errors[0].response?.status).toBe(status);
                    if (status) {
                        expect(errors[0].response?.headers["x-renewal"]).toBe("preserved");
                    }
                });
            });

            it("Should override only one call with a positive retry limit", async () => {
                let attempts = 0;
                installTransport((config) => {
                    attempts++;
                    return Promise.reject(serviceError(config));
                });
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, retryConfiguration(3, 0));
                const options = { maxRetries: 1, authenticatedUserToken: "authToken" };

                await expectAsync(sdk.renewChatToken(requestId, options)).toBeRejected();
                expect(attempts).toBe(2);
                attempts = 0;
                await expectAsync(sdk.renewChatToken(requestId)).toBeRejected();
                expect(attempts).toBe(4);
            });

            [undefined, -1, 1.5, NaN].forEach((maxRetries) => {
                it(`Should preserve the configured retry count for ${String(maxRetries)}`, async () => {
                    let attempts = 0;
                    installTransport((config) => {
                        attempts++;
                        return Promise.reject(serviceError(config));
                    });
                    const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, retryConfiguration(2, 0));
                    const options = { maxRetries, authenticatedUserToken: undefined };

                    await expectAsync(sdk.renewChatToken(requestId, options)).toBeRejected();
                    expect(attempts).toBe(3);
                });
            });

            const deadlineTransport = (timeouts: number[], stallsAfter: number): AxiosAdapter => (config) => {
                timeouts.push(config.timeout ?? 0);
                if (timeouts.length <= stallsAfter) {
                    return Promise.reject(serviceError(config));
                }
                return new Promise((resolve, reject) => {
                    const timer = window.setTimeout(() => {
                        timers.delete(timer);
                        reject(new AxiosRequestError("Transport deadline", AxiosRequestError.ECONNABORTED, config));
                    }, config.timeout);
                    timers.add(timer);
                });
            };

            it("Should share the default 15 second deadline across real retry delays and transport timeouts", async () => {
                const timeouts: number[] = [];
                installTransport(deadlineTransport(timeouts, 3));
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration);
                const started = performance.now();

                await expectAsync(sdk.renewChatToken(requestId)).toBeRejectedWithError(sdk.HTTPTimeOutErrorMessage);

                const elapsed = performance.now() - started;
                expect(timeouts.length).toBe(4);
                expect(timeouts[0]).toBe(15000);
                expect(timeouts[1]).toBeLessThanOrEqual(13000);
                expect(timeouts[2]).toBeLessThanOrEqual(9000);
                expect(timeouts[3]).toBeLessThanOrEqual(1000);
                expect(timeouts[3]).toBeGreaterThan(0);
                expect(elapsed).toBeGreaterThanOrEqual(14500);
                expect(elapsed).toBeLessThan(18000);
            }, 22000);

            it("Should share a custom timeout without resetting it on retry", async () => {
                const timeouts: number[] = [];
                installTransport(deadlineTransport(timeouts, 1));
                const configuration = retryConfiguration(2, 20);
                configuration.defaultRequestTimeout = 400;
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, configuration);
                const started = performance.now();

                await expectAsync(sdk.renewChatToken(requestId)).toBeRejectedWithError(sdk.HTTPTimeOutErrorMessage);

                expect(timeouts.length).toBe(2);
                expect(timeouts[0]).toBe(400);
                expect(timeouts[1]).toBeLessThanOrEqual(360);
                expect(timeouts[1]).toBeGreaterThan(0);
                expect(performance.now() - started).toBeLessThan(800);
            });

            it("Should preserve a disabled timeout across real retries", async () => {
                const timeouts: number[] = [];
                installTransport((config) => {
                    timeouts.push(config.timeout ?? 0);
                    if (timeouts.length === 1) {
                        return Promise.reject(serviceError(config));
                    }
                    return Promise.resolve({
                        data: { ...renewResponse }, status: 200, statusText: "OK", headers: new AxiosHeaders(), config
                    });
                });
                const configuration = retryConfiguration(1, 10);
                configuration.defaultRequestTimeout = 0;
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, configuration);

                const response = await sdk.renewChatToken(requestId);

                expect(timeouts).toEqual([0, 0]);
                expect(response.Token).toBe(renewResponse.Token);
            });
        });

        // Uses the real retry handler and axios so retries, headers and logging run end to end
        describe("with the real retry handler", () => {
            let mock: MockAdapter;
            let logSpy: jasmine.Spy;

            beforeEach(() => {
                (axiosRetryHandler.default as jasmine.Spy).and.callThrough();
                mock = new MockAdapter(axios);
                logSpy = spyOn(logger, "logClientSdkTelemetryEvent").and.callFake(() => { });
                const originalSetTimeout = window.setTimeout.bind(window);
                spyOn(window, "setTimeout").and.callFake(((handler: () => void) => originalSetTimeout(handler, 0)) as any);
            });

            afterEach(() => {
                mock.restore();
            });

            it("Should not retry a 404", async () => {
                mock.onGet(/.*/).reply(404);
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);

                await expectAsync(sdk.renewChatToken(requestId)).toBeRejected();

                expect(mock.history.get.length).toBe(1);
            });

            it("Should retry a 5xx", async () => {
                mock.onGet(/.*/).replyOnce(500).onGet(/.*/).replyOnce(200, { ...renewResponse });
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);

                const data = await sdk.renewChatToken(requestId);

                expect(mock.history.get.length).toBe(2);
                expect(data.Token).toEqual(renewResponse.Token);
            });

            it("Should send the AuthCodeNonce on the auth route and keep the new nonce", async () => {
                mock.onGet(/.*/).replyOnce(200, { ...renewResponse }, { authcodenonce: "nonce2" });
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);
                (sdk as any).configuration.authCodeNonce = "nonce1";

                await sdk.renewChatToken(requestId, { authenticatedUserToken: "authToken" });

                expect(mock.history.get[0].headers?.[OmnichannelHTTPHeaders.authCodeNonce]).toEqual("nonce1");
                expect((sdk as any).configuration.authCodeNonce).toEqual("nonce2");
            });

            it("Should not log the renewed token or the authenticated user token", async () => {
                mock.onGet(/.*/).replyOnce(200, { ...renewResponse });
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);

                await sdk.renewChatToken(requestId, { authenticatedUserToken: "authToken" });

                expect(logSpy).toHaveBeenCalled();
                const logged = JSON.stringify(logSpy.calls.allArgs());
                expect(logged).not.toContain(renewResponse.Token);
                expect(logged).not.toContain(renewResponse.VoiceVideoCallToken.Token);
                expect(logged).not.toContain("authToken");
            });

            it("Should reject with the invalid data error when the body is null and a logger is set", async () => {
                mock.onGet(/.*/).replyOnce(200, null);
                const sdk = new SDK(ochannelConfig as IOmnichannelConfiguration, undefined, ocsdkLogger);

                await expectAsync(sdk.renewChatToken(requestId)).toBeRejectedWithError("Invalid data received from renewChatToken");
            });
        });
    });
});
