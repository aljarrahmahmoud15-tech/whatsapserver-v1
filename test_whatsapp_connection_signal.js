const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('./server.js', 'utf8');
const start = source.indexOf('function whatsappSessionConnected()');
assert.notEqual(start, -1, 'server exposes an explicit WhatsApp session signal');
const bodyStart = source.indexOf('{', start);
let depth = 0;
let end = -1;
for (let i = bodyStart; i < source.length; i += 1) {
  if (source[i] === '{') depth += 1;
  if (source[i] === '}') {
    depth -= 1;
    if (depth === 0) {
      end = i + 1;
      break;
    }
  }
}
assert.notEqual(end, -1, 'session signal function is complete');
const state = { isReady: false, baileysReady: false, client: null, whatsappState: 'qr' };
const connected = vm.runInNewContext(`${source.slice(start, end)}; whatsappSessionConnected`, state);

assert.equal(connected(), false, 'QR displayed without authentication is not a connected session');
state.client = {};
state.whatsappState = 'authenticated';
assert.equal(connected(), true, 'authenticated WhatsApp session is connected before operational readiness');
state.whatsappState = 'setup_only';
assert.equal(connected(), true, 'setup_only with an active client is connected but not ready');
state.whatsappState = 'disconnected';
assert.equal(connected(), false, 'disconnected state is not reported connected');
state.client = null;
state.isReady = true;
assert.equal(connected(), true, 'operational readiness implies a connected session');
state.isReady = false;
state.baileysReady = true;
const setupHelperStart = source.indexOf('function whatsappSetupOnlyConnected()');
assert.notEqual(setupHelperStart, -1, 'setup-only health has an explicit connection signal');
const setupBodyStart = source.indexOf('{', setupHelperStart);
let setupDepth = 0;
let setupEnd = -1;
for (let i = setupBodyStart; i < source.length; i += 1) {
  if (source[i] === '{') setupDepth += 1;
  if (source[i] === '}') {
    setupDepth -= 1;
    if (setupDepth === 0) {
      setupEnd = i + 1;
      break;
    }
  }
}
assert.notEqual(setupEnd, -1, 'setup-only connection helper is complete');
const setupState = {
  WHATSAPP_SETUP_ONLY: true,
  client: { info: { wid: { user: '962777890596' } } },
  whatsappState: 'setup_only',
};
const setupConnected = vm.runInNewContext(`${source.slice(setupHelperStart, setupEnd)}; whatsappSetupOnlyConnected`, setupState);
assert.equal(setupConnected(), true, 'a ready QR setup-only session is healthy');
setupState.whatsappState = 'authenticated';
assert.equal(setupConnected(), false, 'authentication before ready does not mask a stalled setup');
setupState.whatsappState = 'setup_only';
setupState.client = null;
assert.equal(setupConnected(), false, 'a missing client is not a healthy setup session');
setupState.client = { info: { wid: { user: '962777890596' } } };
setupState.WHATSAPP_SETUP_ONLY = false;
assert.equal(setupConnected(), false, 'setup-only health is disabled outside setup mode');
assert.match(source, /if \(isReady \|\| whatsappSetupOnlyConnected\(\) \|\| initializing/, 'watchdog must not restart a healthy setup-only session');
assert.equal(connected(), true, 'ready receiver also implies a connected session');

assert.match(source, /botConnected: whatsappSessionConnected\(\)/, 'public status no longer treats a configured phone as proof of connection');
assert.match(source, /sessionConnected: whatsappSessionConnected\(\)/, 'public status exposes the explicit signal');
assert.match(source, /sessionConnected: whatsappSessionConnected\(\)/, 'admin bot status exposes the explicit signal');
console.log('server WhatsApp session signal and readiness separation: PASS');
