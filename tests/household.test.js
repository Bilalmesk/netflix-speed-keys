'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createHouseholdModule } = require('../src/core/household.js');

const h = createHouseholdModule();

test('exposes the household field names it neutralizes', () => {
  assert.deepEqual(h.HOUSEHOLD_FIELDS, ['clcsInterstitialLolomo', 'clcsInterstitialPlaybackV2']);
});

test('isNetflixGraphQL matches only netflix.com graphql endpoints', () => {
  assert.equal(h.isNetflixGraphQL('https://www.netflix.com/graphql'), true);
  assert.equal(h.isNetflixGraphQL('https://www.netflix.com/graphql?x=1'), true);
  assert.equal(h.isNetflixGraphQL({ url: 'https://api.netflix.com/graphql' }), true);
  assert.equal(h.isNetflixGraphQL('https://www.netflix.com/browse'), false);
  assert.equal(h.isNetflixGraphQL('https://evil.example.com/graphql'), false);
  assert.equal(
    h.isNetflixGraphQL('http://evil.com/proxy?target=https://www.netflix.com/graphql'),
    false,
  );
  assert.equal(h.isNetflixGraphQL('/graphql'), false);
  assert.equal(h.isNetflixGraphQL(undefined), false);
});

test('transformHouseholdPayload blanks household payloads and keeps the rest', () => {
  assert.deepEqual(h.transformHouseholdPayload({ data: { clcsInterstitialPlaybackV2: { a: 1 } } }), {
    changed: true,
    value: {},
  });
  assert.deepEqual(h.transformHouseholdPayload({ data: { clcsInterstitialLolomo: {} } }), {
    changed: true,
    value: {},
  });
  assert.deepEqual(h.transformHouseholdPayload({ data: { other: 1 } }), {
    changed: false,
    value: { data: { other: 1 } },
  });
  assert.deepEqual(
    h.transformHouseholdPayload([{ data: { clcsInterstitialLolomo: {} } }, { data: { ok: 1 } }]),
    { changed: true, value: [{}, { data: { ok: 1 } }] },
  );
  assert.deepEqual(h.transformHouseholdPayload(null), { changed: false, value: null });
  assert.deepEqual(h.transformHouseholdPayload('nope'), { changed: false, value: 'nope' });
  assert.deepEqual(h.transformHouseholdPayload({ data: null }), {
    changed: false,
    value: { data: null },
  });
});

function fakeHouseholdWin(isEnabled) {
  const originalFetch = async (input) =>
    new Response(JSON.stringify({ data: { clcsInterstitialLolomo: { timeline: 1 } } }), {
      status: 200,
      headers: { 'content-type': 'application/json', 'content-length': '52' },
      url: String(typeof input === 'string' ? input : input?.url ?? ''),
    });

  return {
    fetch: originalFetch,
    lastFetchCalls: [],
  };
}

test('install patches fetch to blank household payloads when enabled', async () => {
  let enabled = true;
  const win = fakeHouseholdWin(() => enabled);
  win.fetch = async (input) => {
    win.lastFetchCalls.push(input);
    return new Response(JSON.stringify({ data: { clcsInterstitialLolomo: { timeline: 1 } } }), {
      status: 200,
      headers: { 'content-type': 'application/json', 'content-length': '52' },
      url: typeof input === 'string' ? input : input?.url ?? '',
    });
  };

  const installed = h.install({ win, isEnabled: () => enabled });
  assert.equal(installed.installed, true);
  assert.equal(installed.fetch, true);
  assert.equal(installed.xhr, false);

  const response = await win.fetch('https://www.netflix.com/graphql');
  assert.deepEqual(await response.json(), {});

  enabled = false;
  const passthrough = await win.fetch('https://www.netflix.com/graphql');
  assert.deepEqual(await passthrough.json(), { data: { clcsInterstitialLolomo: { timeline: 1 } } });
});

test('install leaves non-graphql responses and non-household payloads alone', async () => {
  const win = fakeHouseholdWin(() => true);
  win.fetch = async (input) =>
    new Response(
      JSON.stringify(
        typeof input === 'string' && input.includes('/graphql')
          ? { data: { other: 1 } }
          : { data: { clcsInterstitialLolomo: {} } },
      ),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );

  h.install({ win, isEnabled: () => true });

  const graphql = await win.fetch('https://www.netflix.com/graphql');
  assert.deepEqual(await graphql.json(), { data: { other: 1 } });

  const elsewhere = await win.fetch('https://www.netflix.com/shakti/other');
  assert.deepEqual(await elsewhere.json(), { data: { clcsInterstitialLolomo: {} } });
});

test('install is idempotent and never double-wraps', async () => {
  const win = fakeHouseholdWin(() => true);
  win.fetch = async () => new Response(JSON.stringify({ data: { clcsInterstitialLolomo: {} } }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });

  assert.equal(h.install({ win, isEnabled: () => true }).installed, true);
  assert.deepEqual(h.install({ win, isEnabled: () => true }), { installed: false, fetch: false, xhr: false });

  const response = await win.fetch('https://www.netflix.com/graphql');
  assert.deepEqual(await response.json(), {});
});

class FakeXHR {
  constructor() {
    this.readyState = 0;
    this.status = 0;
    this.responseType = '';
    this.__text = '';
    this.opened = null;
  }

  open(method, url) {
    this.opened = { method, url };
  }

  get responseText() {
    return this.__text;
  }

  get response() {
    return this.responseType === 'json' ? JSON.parse(this.__text) : this.__text;
  }
}

function makeXHRSubclass() {
  const base = class FakeXHR {
    constructor() {
      this.readyState = 0;
      this.status = 0;
      this.responseType = '';
      this.__text = '';
      this.opened = null;
    }

    open(method, url) {
      this.opened = { method, url };
    }

    get responseText() {
      return this.__text;
    }

    get response() {
      return this.responseType === 'json' ? JSON.parse(this.__text) : this.__text;
    }
  };
  return base;
}

test('install patches XHR household payloads on graphql responses only', () => {
  const win = { XMLHttpRequest: makeXHRSubclass() };
  const installed = h.install({ win, isEnabled: () => true });
  assert.equal(installed.installed, true);
  assert.equal(installed.fetch, false);
  assert.equal(installed.xhr, true);

  const xhr = new win.XMLHttpRequest();
  xhr.open('POST', 'https://www.netflix.com/graphql');
  xhr.readyState = 4;
  xhr.status = 200;
  xhr.responseType = '';
  xhr.__text = JSON.stringify({ data: { clcsInterstitialLolomo: {} } });
  assert.equal(xhr.responseText, '{}');
  assert.equal(xhr.response, '{}');

  const untouched = new win.XMLHttpRequest();
  untouched.open('POST', 'https://www.netflix.com/browse');
  untouched.readyState = 4;
  untouched.status = 200;
  untouched.responseType = '';
  untouched.__text = JSON.stringify({ data: { clcsInterstitialLolomo: {} } });
  assert.equal(
    untouched.responseText,
    JSON.stringify({ data: { clcsInterstitialLolomo: {} } }),
  );

  const failed = new win.XMLHttpRequest();
  failed.open('POST', 'https://www.netflix.com/graphql');
  failed.readyState = 4;
  failed.status = 500;
  failed.responseType = '';
  failed.__text = JSON.stringify({ data: { clcsInterstitialLolomo: {} } });
  assert.equal(failed.responseText, JSON.stringify({ data: { clcsInterstitialLolomo: {} } }));

  const early = new win.XMLHttpRequest();
  early.open('POST', 'https://www.netflix.com/graphql');
  early.readyState = 2;
  early.status = 200;
  early.responseType = '';
  early.__text = JSON.stringify({ data: { clcsInterstitialLolomo: {} } });
  assert.equal(early.responseText, JSON.stringify({ data: { clcsInterstitialLolomo: {} } }));
});

test('XHR patch respects the live isEnabled gate', () => {
  const win = { XMLHttpRequest: makeXHRSubclass() };
  let enabled = true;
  h.install({ win, isEnabled: () => enabled });

  const xhr = new win.XMLHttpRequest();
  xhr.open('POST', 'https://www.netflix.com/graphql');
  xhr.readyState = 4;
  xhr.status = 200;
  xhr.__text = JSON.stringify({ data: { clcsInterstitialLolomo: {} } });
  assert.equal(xhr.responseText, '{}');

  enabled = false;
  const later = new win.XMLHttpRequest();
  later.open('POST', 'https://www.netflix.com/graphql');
  later.readyState = 4;
  later.status = 200;
  later.__text = JSON.stringify({ data: { clcsInterstitialLolomo: {} } });
  assert.equal(later.responseText, JSON.stringify({ data: { clcsInterstitialLolomo: {} } }));
});
