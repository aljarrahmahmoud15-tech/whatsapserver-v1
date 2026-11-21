const assert = require('node:assert/strict');
const fs = require('node:fs');
const realIntl = new RegExp(['962779', '110123'].join(''));
const realLocal = new RegExp(['077911', '0123'].join(''));
const retired = new RegExp([['962775', '969880'].join(''), ['077596', '9880'].join('')].join('|'));
const panels = ['admin.html', 'public/index.html', 'public/staff.html'];
for (const file of panels) {
  const source = fs.readFileSync(file, 'utf8');
  assert.doesNotMatch(source, realIntl, `${file} must not hardcode the bot number`);
  assert.doesNotMatch(source, realLocal, `${file} must not hardcode the local bot number`);
  assert.doesNotMatch(source, retired, `${file} must not contain the retired bot identity`);
}
const v27 = fs.readFileSync('public/admin-v27.html', 'utf8');
assert.doesNotMatch(v27, new RegExp("APPROVED_BOT_PHONE_INTL='" + ['962779', '110123'].join('') + "'"));
assert.match(v27, /البوت متصل · \$\{readOnlyBotNumber\(\)\}/);
assert.match(v27, /publicJson\('\/status\?fresh=1'\)/);
assert.match(v27, /function readOnlyBotNumber\(\)\{const bot=state\.bot\?\.bot\|\|state\.bot/);
assert.match(v27, /groupId:data\.status\?\.groupId\|\|null/);
assert.doesNotMatch(v27, retired);
const index = fs.readFileSync('public/index.html', 'utf8');
assert.match(index, /function internationalPhone\(value\)/);
assert.doesNotMatch(index, /data\?\.bot\?\.phoneDisplay|updateHeroOperationCopy\(\{phone\}\)/, 'public shell must not inject protected bot identity');
assert.match(index, /api\('\/status\?fresh=1'\)/);
assert.match(index, /api\('\/api\/admin\/bot\/status\?fresh=1'\)/);
assert.doesNotMatch(index, /updateHeroOperationCopy\(\{phone\}\)/, 'admin bot number must not be written into the public hero');
assert.match(index, /if\(groupCard\)groupCard\.hidden=true;setText\('configured-group-id','—'\)/, 'admin logout clears protected group identity from the public shell');
const statusStart = index.indexOf('async function refreshStatus()');
const statusEnd = index.indexOf('function escapeLive', statusStart);
assert.ok(statusStart >= 0 && statusEnd > statusStart);
assert.doesNotMatch(index.slice(statusStart, statusEnd), /updateHeroOperationCopy/,
  'redacted status must not overwrite protected bot identity');
assert.match(index, /id="ops-bot-phone"/);
assert.doesNotMatch(index, /function localPhone\(/);
const server = fs.readFileSync('server.js', 'utf8');
assert.match(server, /const BOT_PHONE = process\.env\.BOT_PHONE\?\.trim\(\) \|\| normalizedSetupPhone\(LOCAL_WHATSAPP_SETUP\.botPhone\)/);
assert.match(server, /const BOT_PHONE_INTL = process\.env\.BOT_PHONE_INTL\?\.trim\(\) \|\| normalizedSetupPhone\(LOCAL_WHATSAPP_SETUP\.botPhoneIntl\)/);
assert.doesNotMatch(server, retired);
console.log('panel primary identity is dynamic, protected, and zero-hardcoded: PASS');
