# Omnichannel SDK

[![npm version](https://badge.fury.io/js/%40microsoft%2Focsdk.svg)](https://badge.fury.io/js/%40microsoft%2Focsdk)
[![npm Release](https://github.com/microsoft/omnichannel-sdk/actions/workflows/npm-release.yml/badge.svg)](https://github.com/microsoft/omnichannel-sdk/actions/workflows/npm-release.yml)

This repo contains the source code for getting up and running with the Omnichannel SDK on the web using standard web technologies and on mobile using React Native.

# Getting Started

## Prerequisites

- [Node.js 22.12.0 or later](https://nodejs.org/en/)
- [npm](https://www.npmjs.com/)

## Installation

```console
npm install
```

## Build

### Load SDK in memory and watches the changes for development

```console
npm run watch
```

### Build SDK for development

```console
npm run build:dev
```

### Build SDK for production

```console
npm run build:prod
```

### Check lint rules

```console
npm run lint
```console
Lint checks is enabled by default in watch mode.

# Examples

### Initialize SDK

```js
const params = {
 orgUrl: '',
 orgId: '',
 widgetId: '',
}

const ocsdk = Microsoft.CRM.Omnichannel.SDK.SDKProvider.getSDK(params);
window.ocsdk = ocsdk;
```

### Initialize SDK with custom configuration

```js
const params = {
 orgUrl: '',
 orgId: '',
 widgetId: '',
}

const configuration = {
  getChatTokenRetryCount: 35,
  getChatTokenTimeBetweenRetriesOnFailure: 10000,
  maxRequestRetriesOnFailure: 5
};

const ocsdk = Microsoft.CRM.Omnichannel.SDK.SDKProvider.getSDK(params, configuration);
window.ocsdk = ocsdk;
```

### Get Chat Config

```js
// Manually generate request id
const requestId = Microsoft.CRM.Omnichannel.SDK.Util.uuidv4();
try {
 const config = await window.ocsdk.getChatConfig(requestId);
 // success
} catch {
 // failure
}

// Auto generate request id
try {
 const config = await window.ocsdk.getChatConfig();
 // success
} catch {
 // failure
}
```

`getChatConfig` has a 30-second budget for the initial request, retry delays,
and retries. The first request keeps its configured timeout, even when that
timeout exceeds 30 seconds. If the first request fails after the budget expires,
the SDK does not retry it. A shorter configured timeout still applies.
A `Retry-After` delay that does not fit in the remaining time stops retries
rather than being shortened.

To disable all retries for one call, use
`ocsdk.getChatConfig(requestId, false, { maxRetries: 0 })`. A nonnegative integer
overrides `maxRequestRetriesOnFailure` for that call. Omitted or invalid values
keep the configured retry count. The SDK configuration
`getChatConfigRetryOn429: false` disables retries on 429 only.

### Get Chat Token

```js
// Manually generate request id
const requestId = Microsoft.CRM.Omnichannel.SDK.Util.uuidv4();
try {
 const chatToken = await window.ocsdk.getChatToken(requestId);
 // success
} catch {
 // failure
}

// Auto generate request id
try {
  const chatToken = await window.ocsdk.getChatToken();
  const {requestId} = chatToken; // Request ID auto generated used to getChatToken
  // success
} catch {
  // failure
}

```

### Renew Chat Token

```js
// Disable retries for this renewal only; existing authentication options still apply.
const renewedToken = await ocsdk.renewChatToken(requestId, {
  maxRetries: 0,
  authenticatedUserToken: authToken // Omit for an unauthenticated conversation.
});
```

`maxRetries` counts retries after the first request. A nonnegative integer overrides
`maxRequestRetriesOnFailure` for this call only; omitted or invalid values (such as
`-1`, `1.5`, or `NaN`) keep the configured retry count. With `0`, a failed renewal
sends one request. Non-timeout failures retain their original axios error, including
`response.status` and `response.headers`; timeouts keep the existing SDK timeout error.

The configured renewal timeout (15 seconds by default) is shared by the request,
retry delays and retries, not restarted for each attempt. A custom timeout uses
the same budget; `0` disables the timeout. The retry limit does not override this
budget or change which failures are retryable. Higher-level SDK callers must pass
this option explicitly; this API does not change consumer retry behavior.

### Session Init

```js
const requestId = Microsoft.CRM.Omnichannel.SDK.Util.uuidv4();
const optionalParams = {
  authenticatedUserToken: '',
  getContext: true, // Automically gets browser, device, location & os info
  initContext: { // Optional init context to pass
    locale: '', // 'en-us' by default if not set
    originalurl: '', // window.href.location by default
    os: '',
    browser: '',
    device: '',
    longitude: '',
    latitiude: '',
    preChatResponse: {}
  }
};

try {
 await window.ocsdk.sessionInit(requestId, optionalParams);
 // success
} catch {
 // failure
}
```

### Session Close

```js
const requestId = Microsoft.CRM.Omnichannel.SDK.Util.uuidv4();
const optionalParams = {
  authenticatedUserToken: '',
};

try {
 await window.ocsdk.sessionClose(requestId, optionalParams);
 // success
} catch {
 // failure
}
```

### Submit PostChat Response

```js
const requestId = Microsoft.CRM.Omnichannel.SDK.Util.uuidv4();
const postChatResponse = {};
const optionalParams = {
  authenticatedUserToken: '',
};

try {
 await window.ocsdk.submitPostChatResponse(requestId, postChatResponse, optionalParams);
 // success
} catch {
 // failure
}
```

### Get Chat Transcripts

```js
const requestId = Microsoft.CRM.Omnichannel.SDK.Util.uuidv4();
const chatId = ''; // Chat thread ID
const token = ''; // Skype token
const optionalParams = {
  authenticatedUserToken: '',
};

try {
 const response = await window.ocsdk.getChatTranscripts(requestId, chatId, token, optionalParams);
 // success
} catch {
 // failure
}
```

### Email Transcript

```js
const requestId = Microsoft.CRM.Omnichannel.SDK.Util.uuidv4();
const token = ''; // Skype token
const emailRequestBody = { // Email body
  ChatId: '', // Chat thread ID
  EmailAddress: 'contoso@microsoft.com',
  DefaultAttachmentMessage: '',
  CustomerLocale: 'en-us'
};
const optionalParams = {
  authenticatedUserToken: '',
};

try {
 await window.ocsdk.emailTranscript(requestId, token, emailRequestBody, optionalParams);
 // success
} catch {
 // failure
}
```

### Fetch Data Masking Info

```js
// Manually generate request id
const requestId = Microsoft.CRM.Omnichannel.SDK.Util.uuidv4();
try {
  const response = await window.ocsdk.fetchDataMaskingInfo(requestId);
  // success
} catch {
  // failure
}

// Auto generate request id
try {
  const response = await window.ocsdk.fetchDataMaskingInfo();
  // success
} catch {
  // failure
}
```

## SDK Configuration

These are the available config options with its default values for the SDK.

```js
{
  /**
   * Number of times a getchattoken request is retried.
   */
  getChatTokenRetryCount: 35,
  /**
   * Time in milliseconds between two successive getchattoken retry requests.
   */
  getChatTokenTimeBetweenRetriesOnFailure: 10000,
  /**
   * Maximum number of request retries before failing.
   */
  maxRequestRetriesOnFailure: 5,
}
```

## Releasing

See [docs/RELEASING.md](docs/RELEASING.md) for development builds, official npm and GitHub releases, legacy artifacts, and hotfixes.

## Contributing

This project welcomes contributions and suggestions.  Most contributions require you to agree to a
Contributor License Agreement (CLA) declaring that you have the right to, and actually do, grant us
the rights to use your contribution. For details, visit <https://cla.opensource.microsoft.com>.

When you submit a pull request, a CLA bot will automatically determine whether you need to provide
a CLA and decorate the PR appropriately (e.g., status check, comment). Simply follow the instructions
provided by the bot. You will only need to do this once across all repos using our CLA.

This project has adopted the [Microsoft Open Source Code of Conduct](https://opensource.microsoft.com/codeofconduct/).
For more information see the [Code of Conduct FAQ](https://opensource.microsoft.com/codeofconduct/faq/) or
contact [opencode@microsoft.com](mailto:opencode@microsoft.com) with any additional questions or comments.
