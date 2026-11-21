const assert = require('node:assert/strict');
const fs = require('node:fs');

const server = fs.readFileSync('server.js', 'utf8');
const page = fs.readFileSync('public/whatsapp-setup.html', 'utf8');

assert.match(server, /app\.get\("\/whatsapp-setup"/);
assert.match(server, /app\.get\("\/api\/admin\/whatsapp\/setup-state", requireOwnerAdmin/);
assert.match(server, /app\.post\("\/api\/admin\/whatsapp\/setup-group\/inspect", requireOwnerAdmin, adminMutationLimiter/);
assert.match(server, /app\.post\("\/api\/admin\/whatsapp\/setup-group\/save", requireOwnerAdmin, adminMutationLimiter/);
assert.match(server, /app\.post\("\/api\/admin\/whatsapp\/setup-group\/join", requireOwnerAdmin, adminMutationLimiter/);

const saveStart = server.indexOf('app.post("/api/admin/whatsapp/setup-group/save"');
const joinStart = server.indexOf('app.post("/api/admin/whatsapp/setup-group/join"');
const legacyJoinStart = server.indexOf('app.post("/api/admin/group/join-invite"');
const setupStateStart = server.indexOf('app.get("/api/admin/whatsapp/setup-state"');
const inspectStart = server.indexOf('app.post("/api/admin/whatsapp/setup-group/inspect"');
const setupStateRoute = server.slice(setupStateStart, inspectStart);
assert.match(setupStateRoute, /const setupOnlyConnected = whatsappSetupOnlyConnected\(\)/);
assert.match(setupStateRoute, /connectedPhone: isReady \? displayPhone\(connectedBotPhone\(\)\) : setupConnectedPhone \? displayPhone\(setupConnectedPhone\) : null/);
assert.match(setupStateRoute, /identityMatches: isReady \? whatsappSetupPhoneMatches\(\) : setupConnectedPhone \? whatsappSetupPhoneMatches\(\) : null/);
assert.match(setupStateRoute, /whatsappReady: Boolean\(isReady \|\| setupOnlyConnected\)/);
assert(saveStart >= 0 && joinStart > saveStart && legacyJoinStart > joinStart);
const saveRoute = server.slice(saveStart, joinStart);
const joinRoute = server.slice(joinStart, legacyJoinStart);
assert.match(saveRoute, /SAVE_WHATSAPP_GROUP_ALLOWLIST/);
assert.match(saveRoute, /expectedGroupId/);
assert.match(saveRoute, /expectedSize/);
assert.match(saveRoute, /restartRequired: true/);
assert.doesNotMatch(saveRoute, /acceptInvite\(/, 'allowlist save must not add the bot to the group');
assert.match(joinRoute, /JOIN_CONFIGURED_WHATSAPP_GROUP/);
assert.match(joinRoute, /expectedGroupId !== WHATSAPP_GROUP_ID/);
assert.match(joinRoute, /getVerifiedWhatsAppSetupInvite/);
assert.match(joinRoute, /client\.acceptInvite\(invite\.inviteCode\)/);
assert.match(joinRoute, /snapshot\.id !== invite\.groupId/);
assert.match(joinRoute, /normalizedGroupSetupName\(snapshot\.name\)/);
assert.match(joinRoute, /messagesSent: false/);

assert.match(server, /invite\.hostname\.toLowerCase\(\) !== "chat\.whatsapp\.com"/);
assert.match(server, /LOCAL_WHATSAPP_SETUP\.identityScope/);
assert.match(server, /LOCAL_WHATSAPP_SETUP\.groupId/);
assert.match(page, /id="qrButton"/);
assert.match(page, /api\('\/api\/admin\/whatsapp\/setup-group\/inspect'/);
assert.match(page, /api\('\/api\/admin\/whatsapp\/setup-group\/save'/);
assert.match(page, /api\('\/api\/admin\/whatsapp\/setup-group\/join'/);
assert.match(page, /id="allowlistConfirm"/);
assert.match(page, /id="joinConfirm"/);
assert.match(page, /id="expectedGroupId"|expectedGroupId:/);
assert.doesNotMatch(page, /chat\.whatsapp\.com\/[A-Za-z0-9_-]{10,}/, 'an invitation URL/code must not be embedded in the public page');
assert.doesNotMatch(page, /localStorage\.(?:setItem|getItem)/, 'do not persist invite or session data in browser storage');

const dashboard = fs.readFileSync('admin.html', 'utf8');
const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
assert.match(page, /\$\('allowlistConfirm'\)\.checked = false/);
assert.match(page, /\$\('joinConfirm'\)\.checked = false/);
assert.match(page, /window\.setInterval/);
assert.match(dashboard, /href="\/whatsapp-setup"/);
assert.match(packageJson.scripts.start, /--env-file-if-exists=\.env/);

console.log('dedicated WhatsApp setup UI and isolation guards passed');
