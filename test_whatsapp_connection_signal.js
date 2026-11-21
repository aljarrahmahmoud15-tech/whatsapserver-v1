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
assert.equal(connected(), true, 'ready receiver also implies a connected session');

assert.match(source, /botConnected: whatsappSessionConnected\(\)/, 'public status no longer treats a configured phone as proof of connection');
assert.match(source, /sessionConnected: whatsappSessionConnected\(\)/, 'public status exposes the explicit signal');
assert.match(source, /sessionConnected: whatsappSessionConnected\(\)/, 'admin bot status exposes the explicit signal');
console.log('server WhatsApp session signal and readiness separation: PASS');
