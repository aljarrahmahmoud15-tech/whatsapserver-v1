const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const page = fs.readFileSync('./public/admin-v27.html', 'utf8');
const script = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]).at(-1);
const functionStart = script.indexOf('function whatsappConnectionStatus(');
assert.notEqual(functionStart, -1, 'V27 defines a shared WhatsApp connection/readiness classifier');
const bodyStart = script.indexOf('{', functionStart);
let depth = 0;
let functionEnd = -1;
for (let i = bodyStart; i < script.length; i += 1) {
  if (script[i] === '{') depth += 1;
  if (script[i] === '}') {
    depth -= 1;
    if (depth === 0) {
      functionEnd = i + 1;
      break;
    }
  }
}
assert.notEqual(functionEnd, -1, 'classifier function is complete');
const classify = vm.runInNewContext(`${script.slice(functionStart, functionEnd)}; whatsappConnectionStatus`);

const setupOnlyConnected = classify({ botConnected: true, ready: false, whatsappState: 'setup_only' }, {}, {});
assert.equal(setupOnlyConnected.connected, true);
assert.equal(setupOnlyConnected.ready, false);
assert.equal(setupOnlyConnected.label, 'متصل · وضع الإعداد');
assert.equal(setupOnlyConnected.tone, 'warning');
assert.match(setupOnlyConnected.detail, /غير جاهزة للتشغيل/);

const setupOnlyDisconnected = classify({ botConnected: false, ready: false, whatsappState: 'setup_only' }, {}, {});
assert.equal(setupOnlyDisconnected.connected, false);
assert.equal(setupOnlyDisconnected.label, 'وضع الإعداد · غير متصل');
assert.equal(setupOnlyDisconnected.tone, 'bad');

const explicitSessionConnected = classify({ sessionConnected: true, botConnected: false, ready: false, whatsappState: 'setup_only' }, {}, {});
assert.equal(explicitSessionConnected.connected, true);
assert.equal(explicitSessionConnected.ready, false);
const explicitSessionDisconnected = classify({ sessionConnected: false, botConnected: true, ready: false, whatsappState: 'setup_only' }, {}, {});
assert.equal(explicitSessionDisconnected.connected, false, 'explicit session signal must override the legacy fallback');
const healthSessionConnected = classify({}, {}, { whatsapp: { sessionConnected: true, ready: false, state: 'setup_only' } });
assert.equal(healthSessionConnected.connected, true);
const ready = classify({ botConnected: true, ready: true, whatsappState: 'ready' }, {}, {});
assert.equal(ready.connected, true);
assert.equal(ready.ready, true);
assert.equal(ready.label, 'جاهز');
assert.equal(ready.tone, 'good');

assert.match(script, /setService\('waService',wa\.tone,'WhatsApp',wa\.ready\?/);
assert.match(script, /v27RuntimeCard','v27RuntimeState',wa\.ready\?'good':wa\.connected\?'warning':'bad',wa\.label,wa\.detail/);
assert.match(script, /function readOnlyBotNumber\(\)\{const bot=state\.bot\?\.bot\|\|state\.bot\|\|\{\}/);
assert.match(script, /phoneDisplay\|\|bot\.phone\|\|state\.status\?\.phone/);
assert.match(script, /الحالة الحالية<\/span><b>\$\{whatsappConnectionStatus/);
assert.doesNotMatch(script, /\(status\.whatsappState\|\|status\.ready\)\s*\?\s*'جاهز'/);

console.log('V27 WhatsApp connection/readiness states (including setup_only): PASS');
