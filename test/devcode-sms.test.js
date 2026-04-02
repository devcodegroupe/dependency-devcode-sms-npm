'use strict';

const { test, describe, mock, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const https = require('https');
const { DevcodeSms } = require('../src/client');
const { DevcodeSmsError } = require('../src/error');

// ─── Helper: mock https.request ───────────────────────────────────────────────

function mockHttps(statusCode, responseBody) {
  const original = https.request;

  https.request = (_options, callback) => {
    const res = {
      statusCode,
      on(event, handler) {
        if (event === 'data') handler(JSON.stringify(responseBody));
        if (event === 'end') handler();
        return res;
      },
    };
    if (callback) callback(res);
    return {
      on() {},
      write() {},
      end() {},
    };
  };

  return () => { https.request = original; };
}

function mockHttpsNetworkError(errorMessage) {
  const original = https.request;

  https.request = (_options, _callback) => {
    const req = {
      on(event, handler) {
        if (event === 'error') setTimeout(() => handler(new Error(errorMessage)), 0);
        return req;
      },
      write() {},
      end() {},
    };
    return req;
  };

  return () => { https.request = original; };
}

// ─── DevcodeSmsError ──────────────────────────────────────────────────────────

describe('DevcodeSmsError', () => {
  test('is an instance of Error', () => {
    const err = new DevcodeSmsError({ message: 'test error' });
    assert.ok(err instanceof Error);
    assert.ok(err instanceof DevcodeSmsError);
    assert.equal(err.name, 'DevcodeSmsError');
  });

  test('stores statusCode and rawResponse', () => {
    const err = new DevcodeSmsError({ message: 'oops', statusCode: 401, rawResponse: 'Unauthorized' });
    assert.equal(err.statusCode, 401);
    assert.equal(err.rawResponse, 'Unauthorized');
  });

  test('defaults statusCode and rawResponse to null', () => {
    const err = new DevcodeSmsError({ message: 'net error' });
    assert.equal(err.statusCode, null);
    assert.equal(err.rawResponse, null);
  });
});

// ─── Constructor ──────────────────────────────────────────────────────────────

describe('DevcodeSms constructor', () => {
  test('throws when apiKey is missing', () => {
    assert.throws(() => new DevcodeSms({}), DevcodeSmsError);
  });

  test('throws when apiKey is empty string', () => {
    assert.throws(() => new DevcodeSms({ apiKey: '  ' }), DevcodeSmsError);
  });

  test('stores trimmed apiKey', () => {
    const client = new DevcodeSms({ apiKey: '  my_key  ' });
    assert.equal(client.apiKey, 'my_key');
  });

  test('uses default baseUrl', () => {
    const client = new DevcodeSms({ apiKey: 'key' });
    assert.equal(client.baseUrl, 'https://devcodesms.com/developpeur');
  });

  test('accepts custom baseUrl', () => {
    const client = new DevcodeSms({ apiKey: 'key', baseUrl: 'https://staging.example.com' });
    assert.equal(client.baseUrl, 'https://staging.example.com');
  });
});

// ─── sendSms ──────────────────────────────────────────────────────────────────

describe('sendSms', () => {
  test('returns isSuccess: true on 200', async () => {
    const restore = mockHttps(200, { status: 200, code: 'Success', message: 'SMS sent' });
    const client = new DevcodeSms({ apiKey: 'test_key' });

    const result = await client.sendSms({ sender: 'App', phone: '+237659000001', message: 'Hi' });

    assert.equal(result.isSuccess, true);
    assert.equal(result.status, 200);
    assert.equal(result.code, 'Success');
    restore();
  });

  test('returns isSuccess: false when API returns non-200 status', async () => {
    const restore = mockHttps(200, { status: 400, code: 'Erreur', message: 'Invalid key' });
    const client = new DevcodeSms({ apiKey: 'bad_key' });

    const result = await client.sendSms({ sender: 'App', phone: '+237659000001', message: 'Hi' });
    assert.equal(result.isSuccess, false);
    restore();
  });

  test('throws DevcodeSmsError on HTTP 401', async () => {
    const restore = mockHttps(401, 'Unauthorized');
    const client = new DevcodeSms({ apiKey: 'key' });

    await assert.rejects(
      () => client.sendSms({ sender: 'App', phone: '+237000', message: 'Hi' }),
      DevcodeSmsError
    );
    restore();
  });

  test('throws on empty sender', async () => {
    const client = new DevcodeSms({ apiKey: 'key' });
    await assert.rejects(
      () => client.sendSms({ sender: '', phone: '+237000', message: 'Hi' }),
      DevcodeSmsError
    );
  });

  test('throws on empty phone', async () => {
    const client = new DevcodeSms({ apiKey: 'key' });
    await assert.rejects(
      () => client.sendSms({ sender: 'App', phone: '', message: 'Hi' }),
      DevcodeSmsError
    );
  });

  test('throws on empty message', async () => {
    const client = new DevcodeSms({ apiKey: 'key' });
    await assert.rejects(
      () => client.sendSms({ sender: 'App', phone: '+237000', message: '' }),
      DevcodeSmsError
    );
  });

  test('throws DevcodeSmsError on network error', async () => {
    const restore = mockHttpsNetworkError('ECONNREFUSED');
    const client = new DevcodeSms({ apiKey: 'key' });

    await assert.rejects(
      () => client.sendSms({ sender: 'App', phone: '+237000', message: 'Hi' }),
      DevcodeSmsError
    );
    restore();
  });
});

// ─── getBalance ───────────────────────────────────────────────────────────────

describe('getBalance', () => {
  test('parses solde field correctly', async () => {
    const restore = mockHttps(200, { status: 200, code: 'Success', solde: 250, message: 'OK' });
    const client = new DevcodeSms({ apiKey: 'key' });

    const result = await client.getBalance();

    assert.equal(result.isSuccess, true);
    assert.equal(result.balance, 250);
    restore();
  });

  test('parses balance field as fallback', async () => {
    const restore = mockHttps(200, { status: 200, code: 'Success', balance: 100, message: 'OK' });
    const client = new DevcodeSms({ apiKey: 'key' });

    const result = await client.getBalance();
    assert.equal(result.balance, 100);
    restore();
  });
});

// ─── sendBulkSms ──────────────────────────────────────────────────────────────

describe('sendBulkSms', () => {
  test('returns results for all numbers', async () => {
    const restore = mockHttps(200, { status: 200, code: 'Success', message: 'sent' });
    const client = new DevcodeSms({ apiKey: 'key' });

    const results = await client.sendBulkSms({
      sender: 'App',
      phones: ['+237659000001', '+237659000002', '+237659000003'],
      message: 'Bulk test',
    });

    assert.equal(results.length, 3);
    assert.ok(results.every((r) => r.isSuccess));
    restore();
  });

  test('throws on empty phones array', async () => {
    const client = new DevcodeSms({ apiKey: 'key' });
    await assert.rejects(
      () => client.sendBulkSms({ sender: 'App', phones: [], message: 'Hi' }),
      DevcodeSmsError
    );
  });
});
