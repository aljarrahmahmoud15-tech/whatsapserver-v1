const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const root = __dirname;
const source = fs.readFileSync(path.join(root, 'server.js'), 'utf8');

function functionSlice(startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.ok(start >= 0 && end > start, 'actual initialization function boundaries exist');
  return source.slice(start, end);
}

test('dashboard-only mode returns before any WhatsApp client dependency is accessed', async () => {
  const fn = functionSlice('async function initializeWhatsApp() {', 'function connectedBotPhone()');
  // Deliberately provide no client/initializing/createClient/browser dependencies.
  // Reaching the old initialization path would throw instead of resolving.
  const result = vm.runInNewContext(`${fn}\ninitializeWhatsApp();`, {
    process: { env: { WHATSAPP_ENABLED: 'false' } },
  });
  assert.equal(await result, undefined);
});

test('dashboard-only mode blocks Baileys even when its own connection flag is true', async () => {
  const fn = functionSlice('async function initializeBaileys() {', 'function scheduleReconnect()');
  const result = vm.runInNewContext(`${fn}\ninitializeBaileys();`, {
    process: { env: { WHATSAPP_ENABLED: 'false' } },
    BAILEYS_ENABLED: true,
  });
  assert.equal(await result, undefined);
});

test('Render preparation disables WhatsApp and keeps phone/group empty without deployment automation', () => {
  const blueprint = fs.readFileSync(path.join(root, 'render.yaml'), 'utf8');
  assert.match(blueprint, /^    plan: free$/m);
  assert.doesNotMatch(blueprint, /^\s+disk:/m);
  assert.match(blueprint, /key: WHATSAPP_ENABLED\s+value: "false"/);
  assert.match(blueprint, /key: BAILEYS_ENABLED\s+value: "false"/);
  assert.match(blueprint, /key: QR_PUBLIC\s+value: "false"/);
  for (const key of ['BOT_PHONE', 'BOT_PHONE_INTL', 'WHATSAPP_GROUP_ID']) {
    assert.match(blueprint, new RegExp(`key: ${key}\\s+value: ""`));
  }
  assert.match(blueprint, /autoDeploy: false/);
  assert.match(source, /process\.env\.RENDER && WHATSAPP_ENABLED && !WHATSAPP_GROUP_ID/);
  assert.match(source, /if \(WHATSAPP_ENABLED\) \{\s+initializeWhatsApp\(\);\s+startWhatsAppWatchdog\(\);\s+startWhatsAppReactionScanner\(\);/);
  for (const name of ['deploy-render.yml', 'order-flow-monitor.yml']) {
    const workflow = fs.readFileSync(path.join(root, '.github', 'workflows', name), 'utf8');
    assert.match(workflow, /^  workflow_dispatch:/m);
    assert.doesNotMatch(workflow, /^  (push|schedule):/m);
  }
});
