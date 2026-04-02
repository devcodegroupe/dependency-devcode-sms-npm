// ESM re-export — lets users do:
//   import { DevcodeSms } from 'devcode-sms';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { DevcodeSms, DevcodeSmsError } = require('./index.js');

export { DevcodeSms, DevcodeSmsError };
