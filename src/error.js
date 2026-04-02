'use strict';

/**
 * Error thrown when the DevCode SMS API returns an error,
 * or when a network / parsing issue occurs.
 *
 * @example
 * try {
 *   await sms.sendSms({ sender: 'App', phone: '+237...', message: 'Hi' });
 * } catch (err) {
 *   if (err instanceof DevcodeSmsError) {
 *     console.error(`[${err.statusCode}] ${err.message}`);
 *   }
 * }
 */
class DevcodeSmsError extends Error {
  /**
   * @param {object} options
   * @param {string}      options.message     - Human-readable error description.
   * @param {number|null} [options.statusCode] - HTTP status code (null for network errors).
   * @param {string|null} [options.rawResponse] - Raw response body for debugging.
   */
  constructor({ message, statusCode = null, rawResponse = null }) {
    super(message);
    this.name = 'DevcodeSmsError';
    /** @type {number|null} HTTP status code returned by the API. */
    this.statusCode = statusCode;
    /** @type {string|null} Raw server response body (useful for debugging). */
    this.rawResponse = rawResponse;

    // Maintain correct stack trace in V8
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, DevcodeSmsError);
    }
  }
}

module.exports = { DevcodeSmsError };
