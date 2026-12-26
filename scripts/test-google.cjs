const {test} = require('node:test');
const assert = require('node:assert/strict');
const {parseClient} = require('../dist-electron/services/auth.js');
test('Desktop JSON and env use the same client, reject mismatches', () => {
  const secret = 'fixture-secret-123';
  const client = parseClient('GOOGLE_CLIENT_SECRET=' + secret);
  assert.deepEqual(parseClient(JSON.stringify({installed:{client_id:client.clientId, client_secret:secret}})),client);
  assert.throws(() => parseClient('GOOGLE_CLIENT_ID=wrong\nGOOGLE_CLIENT_SECRET=' + secret));
  assert.throws(() => parseClient('{"web":{}}'));
});
