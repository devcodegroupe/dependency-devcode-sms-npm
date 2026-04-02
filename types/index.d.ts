// Type definitions for devcode-sms
// Project: https://devcodesms.com
// Definitions by: DevCode SMS <support@devcodesms.com>

export interface SmsResponse {
  /** HTTP-like status code returned by the API (200 = success). */
  status: number;
  /** Short status string from the API (e.g. "Success", "Erreur"). */
  code: string;
  /** Human-readable result message from the API. */
  message: string;
  /** `true` when status is 200. */
  isSuccess: boolean;
}

export interface BalanceResponse {
  /** HTTP-like status code returned by the API (200 = success). */
  status: number;
  /** Short status string from the API. */
  code: string;
  /** Remaining SMS credits on the account. */
  balance: number;
  /** Human-readable result message from the API. */
  message: string;
  /** `true` when status is 200. */
  isSuccess: boolean;
}

export interface SendSmsOptions {
  /** Sender ID shown to the recipient (max ~11 alphanumeric chars). */
  sender: string;
  /** Recipient phone number in international format, e.g. `+237659373726`. */
  phone: string;
  /** Text body of the SMS. */
  message: string;
}

export interface SendBulkSmsOptions {
  /** Sender ID shown to the recipients. */
  sender: string;
  /** Array of recipient phone numbers in international format. */
  phones: string[];
  /** Text body of the SMS. */
  message: string;
}

export interface DevcodeSmsOptions {
  /**
   * Your DevCode SMS API key.
   * Obtain one at https://devcodesms.com/en/sign-up
   */
  apiKey: string;
  /**
   * Override the API base URL.
   * Useful for testing or staging environments.
   * @default "https://devcodesms.com/developpeur"
   */
  baseUrl?: string;
}

/**
 * Official Node.js client for the DevCode SMS API.
 *
 * @example
 * import { DevcodeSms } from 'devcode-sms';
 *
 * const sms = new DevcodeSms({ apiKey: 'YOUR_API_KEY' });
 *
 * const result = await sms.sendSms({
 *   sender: 'MonApp',
 *   phone: '+237659373726',
 *   message: 'Bonjour!',
 * });
 */
export declare class DevcodeSms {
  /** Your DevCode SMS API key. */
  readonly apiKey: string;
  /** Base URL used for all API requests. */
  readonly baseUrl: string;

  constructor(options: DevcodeSmsOptions);

  /**
   * Sends an SMS to a single recipient.
   * @throws {DevcodeSmsError} On network errors, HTTP errors, or invalid parameters.
   */
  sendSms(options: SendSmsOptions): Promise<SmsResponse>;

  /**
   * Sends the same SMS to multiple recipients in parallel.
   * Results are returned in the same order as `phones`.
   * Individual failures resolve with `isSuccess: false` rather than throwing.
   * @throws {DevcodeSmsError} If `phones` is empty or parameters are invalid.
   */
  sendBulkSms(options: SendBulkSmsOptions): Promise<SmsResponse[]>;

  /**
   * Returns the remaining SMS credit balance for this API key.
   * @throws {DevcodeSmsError} On network errors or API-level failures.
   */
  getBalance(): Promise<BalanceResponse>;
}

/**
 * Error thrown by DevcodeSms when the API or network returns an error.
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
export declare class DevcodeSmsError extends Error {
  /** HTTP status code returned by the API, or `null` for network-level errors. */
  statusCode: number | null;
  /** Raw server response body (useful for debugging). */
  rawResponse: string | null;

  constructor(options: { message: string; statusCode?: number | null; rawResponse?: string | null });
}
