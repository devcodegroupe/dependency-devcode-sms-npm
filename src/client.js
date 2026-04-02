'use strict';

const https = require('https');
const { DevcodeSmsError } = require('./error');

const BASE_URL = 'https://devcodesms.com/developpeur';

/**
 * @typedef {object} SmsResponse
 * @property {number}  status    - HTTP-like status code (200 = success).
 * @property {string}  code      - Short status string from the API.
 * @property {string}  message   - Human-readable result message.
 * @property {boolean} isSuccess - `true` when status === 200.
 */

/**
 * @typedef {object} BalanceResponse
 * @property {number}  status    - HTTP-like status code (200 = success).
 * @property {string}  code      - Short status string from the API.
 * @property {number}  balance   - Remaining SMS credits on the account.
 * @property {string}  message   - Human-readable result message.
 * @property {boolean} isSuccess - `true` when status === 200.
 */

/**
 * @typedef {object} SendSmsOptions
 * @property {string} sender  - Sender ID shown to the recipient (max ~11 alphanumeric chars).
 * @property {string} phone   - Recipient number in international format, e.g. `+237659373726`.
 * @property {string} message - Text body of the SMS.
 */

/**
 * @typedef {object} SendBulkSmsOptions
 * @property {string}   sender  - Sender ID shown to the recipients.
 * @property {string[]} phones  - Array of recipient numbers in international format.
 * @property {string}   message - Text body of the SMS.
 */

/**
 * Official Node.js client for the DevCode SMS API.
 *
 * @example
 * const { DevcodeSms } = require('devcode-sms');
 *
 * const sms = new DevcodeSms({ apiKey: 'YOUR_API_KEY' });
 *
 * // Send a single SMS
 * const result = await sms.sendSms({
 *   sender: 'MonApp',
 *   phone: '+237659373726',
 *   message: 'Bonjour depuis Node.js!',
 * });
 *
 * console.log(result.isSuccess); // true
 *
 * // Check balance
 * const balance = await sms.getBalance();
 * console.log(`Remaining: ${balance.balance} SMS`);
 */
class DevcodeSms {
  /**
   * Creates a new DevcodeSms client.
   *
   * @param {object} options
   * @param {string} options.apiKey  - **Required.** Your DevCode SMS API key.
   *   Obtain one at https://devcodesms.com/en/sign-up
   * @param {string} [options.baseUrl] - Override the API base URL (useful for testing).
   */
  constructor({ apiKey, baseUrl } = {}) {
    if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
      throw new DevcodeSmsError({ message: 'apiKey is required and must be a non-empty string.' });
    }
    /** @type {string} Your DevCode SMS API key. */
    this.apiKey = apiKey.trim();
    /** @type {string} Base URL for all API requests. */
    this.baseUrl = baseUrl || BASE_URL;
  }

  // ─────────────────────────────────────────────
  // Public API
  // ─────────────────────────────────────────────

  /**
   * Sends an SMS to a single recipient.
   *
   * @param {SendSmsOptions} options
   * @returns {Promise<SmsResponse>}
   * @throws {DevcodeSmsError} On network errors, HTTP errors, or invalid parameters.
   *
   * @example
   * const result = await sms.sendSms({
   *   sender: 'MyApp',
   *   phone: '+237659373726',
   *   message: 'Your verification code is 4821.',
   * });
   *
   * if (result.isSuccess) {
   *   console.log('SMS sent!');
   * }
   */
  async sendSms({ sender, phone, message } = {}) {
    this._validateNotEmpty(sender, 'sender');
    this._validateNotEmpty(phone, 'phone');
    this._validateNotEmpty(message, 'message');

    const raw = await this._post(`${this.baseUrl}/Send_sms_dev`, {
      api_key: this.apiKey,
      sender,
      phone,
      message,
    });

    return this._toSmsResponse(raw);
  }

  /**
   * Sends the same SMS to multiple recipients in parallel.
   *
   * Individual failures are returned as response objects with `isSuccess: false`
   * rather than throwing, so you can inspect each result independently.
   *
   * @param {SendBulkSmsOptions} options
   * @returns {Promise<SmsResponse[]>} Results in the same order as `phones`.
   * @throws {DevcodeSmsError} If `phones` is empty or parameters are invalid.
   *
   * @example
   * const results = await sms.sendBulkSms({
   *   sender: 'MyApp',
   *   phones: ['+237659000001', '+237659000002'],
   *   message: 'Flash sale — 20% off today only!',
   * });
   *
   * const sent = results.filter(r => r.isSuccess).length;
   * console.log(`${sent} / ${results.length} SMS delivered.`);
   */
  async sendBulkSms({ sender, phones, message } = {}) {
    if (!Array.isArray(phones) || phones.length === 0) {
      throw new DevcodeSmsError({ message: 'phones must be a non-empty array.' });
    }
    const promises = phones.map((phone) =>
      this.sendSms({ sender, phone, message }).catch((err) => ({
        status: err.statusCode ?? 500,
        code: 'Error',
        message: err.message,
        isSuccess: false,
      }))
    );
    return Promise.all(promises);
  }

  /**
   * Returns the remaining SMS credit balance for this API key.
   *
   * @returns {Promise<BalanceResponse>}
   * @throws {DevcodeSmsError} On network errors or API-level failures.
   *
   * @example
   * const balance = await sms.getBalance();
   * console.log(`You have ${balance.balance} SMS credits remaining.`);
   */
  async getBalance() {
    const raw = await this._post(`${this.baseUrl}/Solde_sms_dev`, {
      api_key: this.apiKey,
    });
    return this._toBalanceResponse(raw);
  }

  // ─────────────────────────────────────────────
  // Private helpers
  // ─────────────────────────────────────────────

  /**
   * Makes a POST request using the built-in `https` module (zero dependencies).
   * @param {string} url
   * @param {object} body
   * @returns {Promise<object>}
   */
  _post(url, body) {
    return new Promise((resolve, reject) => {
      const payload = JSON.stringify(body);
      const parsedUrl = new URL(url);

      const options = {
        hostname: parsedUrl.hostname,
        path: parsedUrl.pathname,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
          'User-Agent': 'devcode-sms-node/1.0.0',
        },
      };

      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          if (res.statusCode < 200 || res.statusCode >= 300) {
            return reject(
              new DevcodeSmsError({
                message: `HTTP error ${res.statusCode}`,
                statusCode: res.statusCode,
                rawResponse: data,
              })
            );
          }
          try {
            let parsed = JSON.parse(data);
            // Some endpoints return a JSON array with one object
            if (Array.isArray(parsed) && parsed.length > 0) {
              parsed = parsed[0];
            }
            resolve(parsed);
          } catch {
            reject(
              new DevcodeSmsError({
                message: 'Failed to parse API response.',
                rawResponse: data,
              })
            );
          }
        });
      });

      req.on('error', (err) => {
        reject(new DevcodeSmsError({ message: `Network error: ${err.message}` }));
      });

      req.write(payload);
      req.end();
    });
  }

  /** @param {object} raw @returns {SmsResponse} */
  _toSmsResponse(raw) {
    const status = this._parseInt(raw.status);
    return {
      status,
      code: String(raw.code ?? raw.status ?? ''),
      // DevCode SMS API uses both "message" and "ressage" keys (typo in their API)
      message: String(raw.message ?? raw.ressage ?? ''),
      isSuccess: status === 200,
    };
  }

  /** @param {object} raw @returns {BalanceResponse} */
  _toBalanceResponse(raw) {
    const status = this._parseInt(raw.status);
    const rawBalance = raw.solde ?? raw.balance ?? raw.credit ?? 0;
    return {
      status,
      code: String(raw.code ?? raw.status ?? ''),
      balance: this._parseInt(rawBalance),
      message: String(raw.message ?? raw.ressage ?? ''),
      isSuccess: status === 200,
    };
  }

  /** @param {*} value @returns {number} */
  _parseInt(value) {
    if (typeof value === 'number') return Math.trunc(value);
    return parseInt(String(value), 10) || 0;
  }

  /** @param {string} value @param {string} fieldName */
  _validateNotEmpty(value, fieldName) {
    if (!value || typeof value !== 'string' || !value.trim()) {
      throw new DevcodeSmsError({ message: `${fieldName} must be a non-empty string.` });
    }
  }
}

module.exports = { DevcodeSms };
