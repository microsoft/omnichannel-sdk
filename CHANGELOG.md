# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Changed

- Main prereleases on npm `next` now use `1.0.1` as the base so they sort above stable `1.0.0`.

## [1.0.0] - 2026-12-09

### API surface

- 1.0.0 is the first stable release. No public export, method, or type from 0.6.0 is removed or renamed; the public entry exports are unchanged (`SDKProvider`, `uuidv4`).
- Additions since 0.6.0 are listed below. The only type-level break is the required `RequestTimeoutConfig.renewChatToken` field for consumers that build a full `RequestTimeoutConfig` object.
- The emitted `lib/**/*.d.ts` files are identical before and after the TypeScript 4.9 to 5.9 upgrade.

### Added

- Added per-call `getChatConfig` `maxRetries`; `0` disables retries for that call.
- Added per-call `renewChatToken.maxRetries`: nonnegative integers override only that call's retry count, `0` disables retries, and omitted or invalid values keep the configured default; existing timeout and raw non-timeout error behavior is unchanged
- Added `getChatConfigRetryOn429` SDK configuration (default `true`) so `getChatConfig` retries on HTTP 429
- Added `RetryCount` to `GetChatConfigSucceeded` and `GetChatConfigFailed` telemetry events
- Added `renewChatToken` SDK method to renew the ACS chat token of an open conversation (`livechatconnector/v2/renewchattoken` and `livechatconnector/v2/auth/renewchattoken`)
- Added `RENEWCHATTOKENSTARTED`, `RENEWCHATTOKENSUCCEEDED`, `RENEWCHATTOKENFAILED` telemetry events in `OCSDKTelemetryEvent` enum
- Added `renewChatToken` to `ISDK` interface, `RequestTimeoutConfig` type, and `waitTimeBetweenRetriesConfigs`; TypeScript consumers that build a full `RequestTimeoutConfig` object must add a `renewChatToken` timeout

### Changed

- Upgraded `axios-retry` to 4.5, `axios` to 1.22 and `@types/node` to 22.20. Retry count, retry condition, delay and 429 handling are unchanged; tests now pin them.
- Upgraded TypeScript to 5.9, ESLint to 9 (flat config in `eslint.config.js`), `typescript-eslint` 8, Prettier 3, Jasmine and `@types/jasmine` 5, `karma-jasmine` 5, `ts-loader` 9, `webpack-merge` 6, `webpack-cli` 7 and `webpack-dev-server` 6. Karma stays; replacing it is follow-up work.
- Builds no longer need `NODE_OPTIONS=--openssl-legacy-provider`.
- Updated GitHub Actions pins (`actions/setup-node` v7.2.0, `softprops/action-gh-release` v3.0.5) and refreshed the lockfile for open Dependabot updates.
- Updated development dependencies and security overrides.
- `getChatConfig` uses a 30-second total retry budget. The first request keeps its configured timeout.
- Main prereleases use npm dist-tag `next`; stable release tags use `latest`. Existing versions are not retagged.
- Release builds use lockfile-only installation and local version preparation; only the separate tarball-publishing job receives OIDC permission.
- Main prerelease versions include the workflow run number (`X.Y.Z-main.<run>.g<sha>`), so newer builds sort higher. A main publish is skipped when `main` has moved to a newer commit or `next` already has a build from the same or a later run, so re-runs cannot move `next` backwards.
- Prerelease `v*-*` tags no longer start the npm or package release workflows.
- The stable release-notes check no longer counts Setext underlines, reference-title lines, HTML entities, or empty-text links as notes.

- Requests no longer reuse `Oc-Sessionid`, `AuthenticatedUserToken`, `AuthCodeNonce`, `Authorization`, `OrganizationId`, or `widgetAppId` from earlier calls; each request sends only the headers it sets
- A caller that clears `sessionId` (as `omnichannel-chat-sdk` `endChat` does) no longer sends the previous session key on later calls, so on orgs that validate it, `getChatTranscripts` (v2) and `makeSecondaryChannelEventRequest` return 401 unless `sessionId` is set again

### Fixed

- Fixed `getChatToken` and `getAgentAvailability` leaving promises pending on empty 2xx responses; they now reject with an `Error` carrying `response.status` and log FAILED telemetry, preserving the existing 204 token reconnect response
- Fixed numeric `retry-after` header being multiplied by `waitTimeInMsBetweenRetries` instead of converted from seconds to milliseconds
- Added random jitter (up to 1s) to retry delays so throttled clients don't retry in lockstep
- Masked the `Oc-Sessionid` header value in telemetry (request headers and axios errors); only its presence is logged
- Fixed SDK methods mutating the shared default request headers, which could send a previous call's auth and session headers on later requests

## [0.6.0] - 2026-08-12

### Added

- Added `getUnreadMessageCount` SDK method to fetch unread message count for authenticated users (auth-only, pre-session badge use case)
- Added `sendReadReceipt` SDK method to mark messages as read (authenticated: via MRT, unauthenticated: via ACS)
- Added `GETUNREADMESSAGECOUNTSTARTED`, `GETUNREADMESSAGECOUNTSUCCEEDED`, `GETUNREADMESSAGECOUNTFAILED`, `SENDREADRECEIPTSTARTED`, `SENDREADRECEIPTSUCCEEDED`, `SENDREADRECEIPTFAILED` telemetry events in `OCSDKTelemetryEvent` enum
- Added `getUnreadMessageCount` and `sendReadReceipt` to `ISDK` interface, `RequestTimeoutConfig` type, and `waitTimeBetweenRetriesConfigs`
- Added `midConversationAuthenticateChat` SDK method to authenticate an ongoing unauthenticated chat session mid-conversation
- Added `livechatconnector/auth/authenticateChat` endpoint in `OmnichannelEndpoints`
- Added `MIDAUTHENTICATECHATSTARTED`, `MIDAUTHENTICATECHATSUCCEEDED`, `MIDAUTHENTICATECHATFAILED` telemetry events in `OCSDKTelemetryEvent` enum
- Added `midConversationAuthenticateChat` to `ISDK` interface, `RequestTimeoutConfig` type, and `waitTimeBetweenRetriesConfigs`
- Added retry support and `authCodeNonce` header handling for mid-conversation authentication
- Updates `sessionId` from response headers after successful mid-conversation authentication
- Add `en-au` (Australian English) to `supportedLocales` list

### Changed

- Added automatic GitHub Releases with changelog notes and the npm tarball for `v*` tags.
- Documented that automatic `main` prereleases and official releases both use the npm `latest` dist-tag.
- Standardized local, pull-request, and release builds on Node.js 22 and declared Node.js `>=22.12.0` as the supported runtime.
- Axios now installs proxy support for its Node.js HTTP adapter; the browser bundle remains unchanged.
- Add `github.repository` guard to release workflows to prevent them from running on forks
- Switch npm publishing to GitHub Actions OIDC trusted publishing (no NPM_TOKEN needed)
- Dev versions now auto-publish on push to main (e.g. `0.5.22-main.abc1234`)
- Add `hotfix/**` branch trigger to npm-release workflow

### Fixed

- Fix npm publish failing for prerelease versions by adding `--tag latest` to publish command
- Use `npx npm@11.12.1` for publish step to fix OIDC trusted publishing (npm 10.9.7 can't do OIDC, and `npm install -g` crashes during self-upgrade)

### Security

- Updated Axios to `^1.19.0`, which requires patched `form-data` and `follow-redirects` versions without adding unused direct dependencies.
- Removed the stale dev-only Lodash override; the regenerated lockfile resolves the patched version through normal transitive constraints.

## [0.5.21] - 2026-01-29

### Fixed

- Added webpack ProvidePlugin to properly polyfill Node.js `process` global for browser environments
- Fixed "process is not defined" error in CICD fresh builds caused by axios dependency using `process.nextTick`
- Added `process@0.11.10` to devDependencies for webpack 5 polyfill support
- Updated webpack.common.js with `resolve.fallback` for process/browser polyfill
- Deprecated `contentBase` in dev wepback config

### Changed

- Webpack configuration now properly handles Node.js globals for browser compatibility

## [0.5.20] - 2026-01-22

### Changed

- Uptake [axios@1.2.0](https://www.npmjs.com/package/axios/v/1.2.0)
- Updated lodash and babel packages for component governance fixes
- Updated package-lock lockfileVersion to 3
- Upgraded to Webpack 5 for improved build performance and security

### Security

- Fixed all remaining package vulnerabilities (npm audit shows 0 vulnerabilities)
- Replaced deprecated `istanbul-instrumenter-loader@3.0.1` with [@jsdevtools/coverage-istanbul-loader@3.0.5](https://www.npmjs.com/package/@jsdevtools/coverage-istanbul-loader)
- Resolved critical `babel-traverse` vulnerability (arbitrary code execution - GHSA-67hx-6x53-jw92)
- Resolved moderate `ajv` vulnerability (prototype pollution - GHSA-v88g-cgmw-v5xw)
- Restored `@babel/plugin-proposal-class-properties@7.18.6` for compatibility

### Fixed

- New approach to prevent pageToken header to contain wrong value for `getPersistentChatHistory`
- Fixed `getPersistentChatHistory` method to make `requestId` a required parameter and ensure it is always provided by the caller.
- Prevent mutation of default headers by creating a shallow copy before modification in `getPersistentChatHistory` method.
- Fixed test compatibility with Webpack 5 - updated all test mocks to properly handle promise-based axios instances
- Added `headers` property to all test response mocks to prevent undefined errors
- Converted async tests to use proper async/await patterns instead of mixing done callbacks with promises
- Added ChromeHeadlessCI launcher for CI/CD environments with `--no-sandbox` flag to fix Chrome sandbox errors in containerized environments (GitHub Actions, etc.)
- Added puppeteer@23.11.1 for reliable headless Chrome testing across all environments

## [0.5.19] 2025-09-14

### Added

- Implemented new function to obtain persistent chat history messages
- Added logging for httpRequestResponseTime

## [0.5.18] - 2025-07-08

### Changed

- Added logging for httpRequestResponseTime

## [0.5.17] - 2025-06-24

### Changed

- Replace `crypto` with `crypto-js` for browser compatibility

## [0.5.16] 2025-05-12

### Fixed

- Updated request id path parameter in getReconnectable Api to standardize the use
- Removed Timeout from telemetry logger

## [0.5.15] 2025-05-09

### Added

- Added correlationId in the header for all oc request

## [0.5.14] 2025-04-09

### Added

- Extend getChatToken to include Ms-Oc-Bot-Application-Id as query parameter.

## [0.5.13] - 2025-03-24

### Added

- Add `AuthTokenDetails` as log data

## [0.5.12] - 2025-03-10

### Added

- Uptake [axios@1.8.2](https://www.npmjs.com/package/axios/v/1.8.2)

## [0.5.11] - 2025-01-29

### Added

- Added new initContext property types for push notification

## [0.5.10] - 2025-01-16

### Added

- Adding validator to remove PI.

## [0.5.9] - 2024-12-05

### Fixed

- Updating exception details telemetry with response data axios field

## [0.5.8] - 2024-10-31

### Changed

- Increase of timeout limit time for GetChatConfig, from 30 secs to 120 secs.

## [0.5.7] - 2024-10-25

### Added

- set open ssl to legacy
- logging response errorCode into telemetry logs
- Improve telemetry to uniformly log all errors for reconnectable chat and reconnect availability

### Fixed

- Add `requestId` as optional parameters for `getReconnectableChats()`

## [0.5.6]

### Fixed

- Fix error propagation when a call to an endpoint timesout
- Fix unit tests

### Added

- Error propagation when getchattoken returns an empty dashboard

## [0.5.5]

### Security

- Uptake [axios@1.7.4](https://www.npmjs.com/package/axios/v/1.7.4)

## [0.5.3] - 2024-06-18

### Added

- added axios-retry library support

## [0.5.2] - 2024-05-20

### Fixed

- Fix `Authenticated Chat Reconnect` APIs using `sig` as query paramater

## [0.5.1] - 2024-05-15

### Fixed

- Remove console logs from `LoggingSanitizer.stripRequestHeadersSensitiveProperties()`

## [0.5.0] - 2024-05-14

### Added

- Add `livechatconnector/v2/lcwfcsdetails` endpoint
- Add `Ms-Oc-User-Agent` as default request headers
- Log `RequestHeaders`

## [0.4.5] - 2024-03-18

### Changed

- Remove telemetry lane, which was duplicating events for GetLWI

## [0.4.4] - 2024-03-18

### Added

- Add configurable wait time between retries componenets, and set to 3 secnds for getLWI, and 1 second for all other requests

## [0.4.3] - 2024-02-28

### Added

- Add `useUnauthReconnectIdSigQueryParam` configuration to use `sig` as query parameter to pass `reconnectId` for `Unauthenticated Chat Reconnect` APIs
- Add `Oc-Sessionid` as part of request headers if exists
- Add configurable wait time between retries componenets, and set to 3 secnds for getLWI, and 1 second for all other requests

## [0.4.2] - 2023-12-06

### Added

- Add `GetChatConfigFailed` telemetry event

### Changed

- Removal of `recursive call` in `LoggingSanitizer` as preventive measure for `stack overflow`

## [0.4.1] - 2023-11-10

### Added

- including changes to handle new library versions.

### Security

- Uptake [axios@1.6.1](https://www.npmjs.com/package/axios/v/1.6.1)
- Uptake [ts-loader@8.4.0](https://www.npmjs.com/package/ts-loader/v/8.4.0)
- Uptake [typescript@4.9.5](https://www.npmjs.com/package/typescript/v/4.9.5)

## [0.4.0] - 2023-07-05

### Added

- `refreshToken` optional query parameter to `getchattoken` endpoint

## [0.3.4] - 2023-03-24

### Added

- `livechatconnector/v3/getchattoken` endpoint
- `livechatconnector/v3/auth/getchattoken` endpoint
- Stop retry when the error is related to out of office hours.
- Send and receive `AuthCodeNonce` header in order to be compliant with Omnichannel's OAuth 2.0 requirement
- Increasing request timeout and add error handling for OAuth 2.0

## [0.3.3] - 2023-01-09

### Fix

- Added `requestTimeoutConfig` and `defaultRequestTimeout` to set timeouts on endpoints.
- Throw `ClientHTTPTimeoutError` exception in case of timeouts.
- Update `InitContext` to include `isProactiveChat`.

## [0.3.2] - 2022-11-03

### Changed

- Update methods to log `RequestPath`, `RequestMethod` and `ResponseStatusCode`

### Fix

- Update `getChatToken`'s `error.response` to be optional

### Security

## [0.3.1] - 2022-07-06

### Added

- Add `RequestPayload`, `RequestPath`, `RequestMethod` and `ResponseStatusCode` as log data
- Strip `Geolocation` log data

### Fix

- Stop `getchattoken` retry calls on `429`
- Fix `axiosRetry` counter

### Changed

- Rename `getQueueAvailability` to `getAgentAvailability`

## [0.3.0] - 2021-09-23

### Added

- Remove sensitive properties from `Error` object
- Return `date` field on `getChatConfig` response
- Add `customerDisplayName` as optional parameter in `sendTypingIndicator`

### Security

- Uptake [@babel/runtime@7.15.4](https://www.npmjs.com/package/@babel/runtime/v/7.15.4)
- Uptake [@types/node@12.20.26](https://www.npmjs.com/package/@types/node/v/12.20.26)
- Uptake [axios@0.21.4](https://www.npmjs.com/package/axios/v/0.21.4)
- Uptake [@babel/cli@7.15.7](https://www.npmjs.com/package/@babel/cli/v/7.15.7)
- Uptake [@babel/core@7.15.5](https://www.npmjs.com/package/@babel/core/v/7.15.5)
- Uptake [@babel/plugin-proposal-class-properties@7.14.5](https://www.npmjs.com/package/@babel/plugin-proposal-class-properties/v/7.14.5)
- Uptake [@babel/plugin-transform-runtime@7.15.0](https://www.npmjs.com/package/@babel/plugin-transform-runtime/v/7.15.0)
- Uptake [@babel/preset-env@7.15.6](https://www.npmjs.com/package/@babel/preset-env/v/7.15.6)
- Uptake [@babel/preset-typescript@7.15.0](https://www.npmjs.com/package/@babel/preset-typescript/v/7.15.0)
- Uptake [@types/jasmine@3.9.1](https://www.npmjs.com/package/@types/jasmine/v/3.9.1)
- Uptake [@typescript-eslint/eslint-plugin@3.10.1](https://www.npmjs.com/package/@typescript-eslint/eslint-plugin/v/3.10.1)
- Uptake [@typescript-eslint/parser@3.10.1](https://www.npmjs.com/package/@typescript-eslint/parser/v/3.10.1)
- Uptake [eslint@7.32.0](https://www.npmjs.com/package/eslint/v/7.32.0)
- Uptake [jasmine@3.9.0](https://www.npmjs.com/package/jasmine/v/3.9.0)
- Uptake [prettier@1.19.1](https://www.npmjs.com/package/prettier/v/1.19.1)
- Uptake [ts-loader@6.2.2](https://www.npmjs.com/package/ts-loader/v/6.2.2)
- Uptake [typescript@3.9.10](https://www.npmjs.com/package/typescript/v/3.9.10)
- Uptake [webpack@4.46.0](https://www.npmjs.com/package/webpack/v/4.46.0)
- Uptake [webpack-cli@3.3.12](https://www.npmjs.com/package/webpack-cli/v/3.3.12)
- Uptake [webpack-dev-server@3.11.2](https://www.npmjs.com/package/webpack-dev-server/v/3.11.2)

## [0.2.0] - 2021-05-05

### Added

- `livechatconnector/v2/auth/getchattoken` endpoint
- `inbound/typingindicator/livechat/sendtypingindicator` endpoint
- `livechatconnector/v2/getchattranscripts` endpoint
- `livechatconnector/v2/auth/getchattranscripts` endpoint

## [0.1.1] - 2021-02-16

### Added

- `livechatconnector/v2/getchattoken` endpoint

### Security

- Uptake [@babel/cli@7.12.1](https://www.npmjs.com/package/@babel/cli/v/7.12.1)
- Uptake [karma@5.2.3](https://www.npmjs.com/package/karma/v/5.2.3)
- Uptake [webpack-dev-server@3.11.0](https://www.npmjs.com/package/webpack-dev-server/v/3.11.0)
- Fix eslint errors
- Uptake [axios@0.21.1](https://www.npmjs.com/package/axios/v/0.21.1)

## [0.1.0] - 2020-09-21

### Added

- Initial release of Omnichannel SDK v0.1.0
