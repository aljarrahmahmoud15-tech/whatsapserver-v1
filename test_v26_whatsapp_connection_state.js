const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const page = fs.readFileSync('./public/admin-v26.html', 'utf8');
const script = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]).at(-1);
const functionStart = script.indexOf('function whatsappConnectionStatus(');
assert.notEqual(functionStart, -1, 'V26 defines a shared WhatsApp connection/readiness classifier');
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

const setupOnlyConnected = classify({ sessionConnected: true, ready: false, whatsappState: 'setup_only' }, {});
assert.equal(setupOnlyConnected.connected, true);
assert.equal(setupOnlyConnected.ready, false);
assert.equal(setupOnlyConnected.label, 'متصل · وضع الإعداد');
assert.equal(setupOnlyConnected.tone, 'warning');
assert.match(setupOnlyConnected.detail, /غير جاهزة للتشغيل/);

const setupOnlyDisconnected = classify({ sessionConnected: false, botConnected: true, ready: false, whatsappState: 'setup_only' }, {});
assert.equal(setupOnlyDisconnected.connected, false, 'explicit live session state overrides the legacy configured-phone flag');
assert.equal(setupOnlyDisconnected.label, 'وضع الإعداد · غير متصل');
assert.equal(setupOnlyDisconnected.tone, 'bad');

const legacySetupOnlyConnected = classify({ botConnected: true, ready: false, whatsappState: 'setup_only' }, {});
assert.equal(legacySetupOnlyConnected.connected, true, 'legacy servers retain V27-compatible fallback behavior');

const ready = classify({ sessionConnected: true, ready: true, whatsappState: 'ready' }, {});
assert.equal(ready.connected, true);
assert.equal(ready.ready, true);
assert.equal(ready.label, 'جاهز');
assert.equal(ready.tone, 'good');

assert.match(script, /whatsappConnectionStatus\(state\.status\|\|\{\},state\.bot\?\.bot\|\|\{\}\)/);
assert.match(script, /Boolean\(state\.status\?\.groupConfigured&&state\.status\?\.groupReceiverReady\)/, 'group remains gated on configured receiver readiness');
assert.match(script, /setService\('waService',wa\.tone,'WhatsApp'/);
assert.match(script, /setService\('groupService',group,'القروب الرسمي'/);
console.log('V26 WhatsApp connection/readiness states (including setup_only): PASS');
