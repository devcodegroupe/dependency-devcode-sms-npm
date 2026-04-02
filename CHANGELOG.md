# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2024-01-01

### Added
- `DevcodeSms` client with API-key authentication.
- `sendSms()` — send a single SMS via the DevCode SMS API.
- `sendBulkSms()` — send to multiple recipients in parallel.
- `getBalance()` — query remaining SMS credits.
- `DevcodeSmsError` with `statusCode` and `rawResponse` for debugging.
- Full TypeScript definitions (`types/index.d.ts`).
- Dual CJS + ESM support.
- Zero external dependencies (uses built-in `https`).
- Full test suite using the built-in Node.js test runner.
